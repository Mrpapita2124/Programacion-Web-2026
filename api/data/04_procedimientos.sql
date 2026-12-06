use cafeteria_40_20;

-- Procedimiento para obtener solo secciones activas que tienen productos asociados
delimiter $$
create procedure obtenerSeccionesActivas()
begin
  select c.id_categoria, c.nombre, c.descripcion, c.icono
  from categorias c
  inner join producto_categoria pc on pc.id_categoria = c.id_categoria
  inner join productos p on p.id_producto = pc.id_producto
  where c.activo = true and p.estado = 'activo'
  group by c.id_categoria, c.nombre, c.descripcion, c.icono
  order by c.id_categoria;
end $$
delimiter ;

set session block_encryption_mode = 'aes-256-ecb';

delimiter $$
create procedure verificar_contrasena(
  in email_dado varchar(150),
  in contrasena_verificar varchar(255)
)
begin
  declare contrasena_usuario char(64);
  set contrasena_usuario = (select password from usuarios where email = email_dado);
  if contrasena_usuario is null then
    select 'El usuario no existe' as resultado;
  elseif contrasena_usuario = sha2(contrasena_verificar, 256) then
    select 'Contrase�a v�lida' as resultado;
  else
    select 'Contrase�a incorrecta' as resultado;
  end if;
end $$
delimiter ;

delimiter $$
create procedure ver_usuarios_descifrados()
begin
  set session block_encryption_mode = 'aes-256-ecb';
  select
    id_usuario,
    nombre,
    apellidos,
    email,
    cast(aes_decrypt(telefono, @aes_key) as char) as telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion
  from usuarios;
end $$
delimiter ;

delimiter $$
create procedure ver_usuario_descifrado(
  in email_dado varchar(150)
)
begin
  set session block_encryption_mode = 'aes-256-ecb';
  select
    id_usuario,
    nombre,
    apellidos,
    email,
    cast(aes_decrypt(telefono, @aes_key) as char) as telefono,
    estado,
    rol,
    acepta_terminos,
    acepta_notificaciones,
    activo,
    fecha_creacion
  from usuarios
  where email = email_dado;
end $$
delimiter ;
delimiter $$
create procedure iniciar_sesion(
  in email_dado varchar(150),
  in contrasena_verificar varchar(255)
)
begin
  declare usuario_id int default null;
  declare contrasena_guardada char(64) default null;

  select id_usuario, password
  into usuario_id, contrasena_guardada
  from usuarios
  where email = email_dado and activo = true
  limit 1;

  if usuario_id is null then
    select 'El usuario no existe' as resultado;
  elseif contrasena_guardada <> sha2(contrasena_verificar, 256) then
    select 'Contraseña incorrecta' as resultado;
  else
    set session block_encryption_mode = 'aes-256-ecb';
    select
      'OK' as resultado,
      id_usuario,
      nombre,
      apellidos,
      email,
      cast(aes_decrypt(telefono, @aes_key) as char) as telefono,
      estado,
      rol,
      acepta_notificaciones,
      fecha_creacion
    from usuarios
    where id_usuario = usuario_id;
  end if;
end $$
delimiter ;


-- Transacción para eliminar usuario, devolver stock de pedidos pendientes y cancelarlos
delimiter $$
create procedure eliminar_usuario(in uid int)
begin
  declare exit handler for sqlexception
  begin
    rollback;
    resignal;
  end;

  start transaction;

  update productos p
  inner join (
    select producto_id, sum(cant) as total_devolver
    from (
      select pi.id_producto as producto_id, pi.cantidad as cant
      from pedido_items pi
      inner join pedidos ped on ped.id_pedido = pi.id_pedido
      where ped.id_usuario = uid and ped.estado = 'pendiente'
      union all
      select ppr.id_producto as producto_id, (pp.cantidad * ppr.cantidad) as cant
      from pedido_promociones pp
      inner join promocion_productos ppr on ppr.id_promocion = pp.id_promocion
      inner join pedidos ped on ped.id_pedido = pp.id_pedido
      where ped.id_usuario = uid and ped.estado = 'pendiente'
    ) dev_union
    group by producto_id
  ) dev on dev.producto_id = p.id_producto
  set p.disponibles = p.disponibles + dev.total_devolver;

  update pedidos
  set estado = 'cancelado'
  where id_usuario = uid and estado = 'pendiente';

  delete from usuarios where id_usuario = uid;

  commit;
end $$
delimiter ;


-- Transacción para realizar un pedido (productos individuales y combos), descontar stock y registrar ítems
delimiter $$
create procedure realizar_pedido(
  in cid int,
  in uid int,
  in nombre_pedido varchar(100),
  in notas_pedido text
)
begin
  declare nuevo_pedido_id int;
  declare total_productos decimal(10,2) default 0.00;
  declare total_promos decimal(10,2) default 0.00;
  declare total_calculado decimal(10,2) default 0.00;
  declare items_solicitados int default 0;
  declare prods_validos int default 0;
  declare promos_validas int default 0;
  declare promos_fuera_fecha int default 0;
  declare sin_stock int default 0;

  declare exit handler for sqlexception
  begin
    rollback;
    resignal;
  end;

  start transaction;

  set items_solicitados = (select count(*) from carrito_items where id_carrito = cid)
                        + (select count(*) from carrito_promociones where id_carrito = cid);
  if items_solicitados = 0 then
    signal sqlstate '45000' set message_text = 'El carrito no puede estar vacío';
  end if;

  select count(*) into prods_validos
  from carrito_items ci
  inner join productos p on p.id_producto = ci.id_producto and p.estado = 'activo'
  where ci.id_carrito = cid and ci.cantidad > 0;

  select count(*) into promos_validas
  from carrito_promociones cp
  inner join promociones pr on pr.id_promocion = cp.id_promocion
    and pr.estado in ('pendiente', 'disponible')
    and now() between pr.fecha_inicio and pr.fecha_fin
  where cp.id_carrito = cid
    and cp.cantidad > 0
    and exists (select 1 from promocion_productos pp where pp.id_promocion = pr.id_promocion);

  if (prods_validos + promos_validas) <> items_solicitados then
    select count(*) into promos_fuera_fecha
    from carrito_promociones cp
    inner join promociones pr on pr.id_promocion = cp.id_promocion and pr.estado <> 'cancelada'
    where cp.id_carrito = cid and now() not between pr.fecha_inicio and pr.fecha_fin;

    if promos_fuera_fecha > 0 then
      signal sqlstate '45000' set message_text = 'Una o más promociones del carrito no están vigentes actualmente';
    end if;

    signal sqlstate '45000' set message_text = 'Uno o más productos, promociones o cantidades son inválidos';
  end if;

  select count(*) into sin_stock
  from (
    select producto_id, sum(cant) as total_pedida
    from (
      select ci.id_producto as producto_id, ci.cantidad as cant
      from carrito_items ci
      where ci.id_carrito = cid
      union all
      select pp.id_producto as producto_id, (cp.cantidad * pp.cantidad) as cant
      from carrito_promociones cp
      inner join promocion_productos pp on pp.id_promocion = cp.id_promocion
      where cp.id_carrito = cid
    ) demanda
    group by producto_id
  ) req
  inner join productos p on p.id_producto = req.producto_id
  where p.disponibles < req.total_pedida or p.estado <> 'activo';

  if sin_stock > 0 then
    signal sqlstate '45000' set message_text = 'No hay suficientes existencias para cubrir los productos o combos del pedido';
  end if;

  select ifnull(sum(p.precio * ci.cantidad), 0.00) into total_productos
  from carrito_items ci
  inner join productos p on p.id_producto = ci.id_producto
  where ci.id_carrito = cid;

  select ifnull(sum(pr.precio * cp.cantidad), 0.00) into total_promos
  from carrito_promociones cp
  inner join promociones pr on pr.id_promocion = cp.id_promocion
  where cp.id_carrito = cid;

  set total_calculado = total_productos + total_promos;

  insert into pedidos (id_usuario, nombre, notas, total, estado)
  values (uid, nombre_pedido, notas_pedido, total_calculado, 'pendiente');
  set nuevo_pedido_id = last_insert_id();

  insert into pedido_items (id_pedido, id_producto, cantidad, precio_unitario)
  select nuevo_pedido_id, p.id_producto, ci.cantidad, p.precio
  from carrito_items ci
  inner join productos p on p.id_producto = ci.id_producto
  where ci.id_carrito = cid;

  insert into pedido_promociones (id_pedido, id_promocion, cantidad)
  select nuevo_pedido_id, pr.id_promocion, cp.cantidad
  from carrito_promociones cp
  inner join promociones pr on pr.id_promocion = cp.id_promocion
  where cp.id_carrito = cid;

  update productos p
  inner join (
    select producto_id, sum(cant) as total_pedida
    from (
      select ci.id_producto as producto_id, ci.cantidad as cant
      from carrito_items ci
      where ci.id_carrito = cid
      union all
      select pp.id_producto as producto_id, (cp.cantidad * pp.cantidad) as cant
      from carrito_promociones cp
      inner join promocion_productos pp on pp.id_promocion = cp.id_promocion
      where cp.id_carrito = cid
    ) demanda
    group by producto_id
  ) req on req.producto_id = p.id_producto
  set p.disponibles = p.disponibles - req.total_pedida;

  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = pr.id_promocion
  ), 0)
  where pr.id_promocion in (
    select distinct pp2.id_promocion
    from promocion_productos pp2
    where pp2.id_producto in (
      select producto_id from (
        select ci.id_producto as producto_id
        from carrito_items ci
        where ci.id_carrito = cid
        union
        select pp3.id_producto as producto_id
        from carrito_promociones cp
        inner join promocion_productos pp3 on pp3.id_promocion = cp.id_promocion
        where cp.id_carrito = cid
      ) prod_afectados
    )
  );

  delete from carrito_items where id_carrito = cid;
  delete from carrito_promociones where id_carrito = cid;
  if uid is null then
    delete from carritos where id_carrito = cid;
  end if;

  commit;

  select nuevo_pedido_id, total_calculado;
end $$

drop procedure if exists cancelar_pedido $$
create procedure cancelar_pedido(in pid int)
begin
  declare estado_actual varchar(20) default null;

  declare exit handler for sqlexception
  begin
    rollback;
    resignal;
  end;

  start transaction;

  select estado into estado_actual
  from pedidos
  where id_pedido = pid
  for update;

  if estado_actual is null then
    signal sqlstate '45000' set message_text = 'Pedido no encontrado';
  end if;

  if estado_actual in ('entregado', 'cancelado') then
    signal sqlstate '45000' set message_text = 'Este pedido ya finalizó y no puede cancelarse';
  end if;

  update productos p
  inner join (
    select producto_id, sum(cant) as total_devolver
    from (
      select pi.id_producto as producto_id, pi.cantidad as cant
      from pedido_items pi
      where pi.id_pedido = pid
      union all
      select ppr.id_producto as producto_id, (pp.cantidad * ppr.cantidad) as cant
      from pedido_promociones pp
      inner join promocion_productos ppr on ppr.id_promocion = pp.id_promocion
      where pp.id_pedido = pid
    ) dev_union
    group by producto_id
  ) dev on dev.producto_id = p.id_producto
  set p.disponibles = p.disponibles + dev.total_devolver;

  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = pr.id_promocion
  ), 0);

  update pedidos
  set estado = 'cancelado'
  where id_pedido = pid;

  commit;
end $$
delimiter ;
