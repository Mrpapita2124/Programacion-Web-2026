use cafeteria_40_20;

set session block_encryption_mode = 'aes-256-ecb';

delimiter $$
create trigger proteger_usuario_insert
before insert on usuarios
for each row
begin
  if @aes_key is null or @aes_key = '' then
    signal sqlstate '45000' set message_text = 'Clave de cifrado @aes_key no configurada en la sesión';
  end if;
  set new.password = sha2(new.password, 256);
  set new.telefono = aes_encrypt(new.telefono, @aes_key);
end $$
delimiter ;

delimiter $$
create trigger proteger_usuario_update
before update on usuarios
for each row
begin
  if new.password <> old.password then
    set new.password = sha2(new.password, 256);
  end if;
  if new.telefono <> old.telefono then
    if @aes_key is null or @aes_key = '' then
      signal sqlstate '45000' set message_text = 'Clave de cifrado @aes_key no configurada en la sesión';
    end if;
    set new.telefono = aes_encrypt(new.telefono, @aes_key);
  end if;
end $$
delimiter ;

delimiter $$
drop trigger if exists inicializar_stock_promocion $$
create trigger inicializar_stock_promocion
before insert on promociones
for each row
begin
  set new.disponibles = 0;
end $$

drop trigger if exists recalcular_combo_al_agregar_producto $$
create trigger recalcular_combo_al_agregar_producto
after insert on promocion_productos
for each row
begin
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = new.id_promocion
  ), 0)
  where pr.id_promocion = new.id_promocion;
end $$

drop trigger if exists recalcular_combo_al_editar_producto $$
create trigger recalcular_combo_al_editar_producto
after update on promocion_productos
for each row
begin
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = new.id_promocion
  ), 0)
  where pr.id_promocion = new.id_promocion;
end $$

drop trigger if exists recalcular_combo_al_quitar_producto $$
create trigger recalcular_combo_al_quitar_producto
after delete on promocion_productos
for each row
begin
  update promociones pr
  set pr.disponibles = ifnull((
    select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
    from promocion_productos pp
    inner join productos p on p.id_producto = pp.id_producto
    where pp.id_promocion = old.id_promocion
  ), 0)
  where pr.id_promocion = old.id_promocion;
end $$

drop trigger if exists actualizar_estado_y_stock_al_editar_producto $$
create trigger actualizar_estado_y_stock_al_editar_producto
after update on productos
for each row
begin
  if new.disponibles <> old.disponibles then
    update promociones pr
    set pr.disponibles = ifnull((
      select min(floor(greatest(p.disponibles, 0) / pp.cantidad))
      from promocion_productos pp
      inner join productos p on p.id_producto = pp.id_producto
      where pp.id_promocion = pr.id_promocion
    ), 0)
    where pr.id_promocion in (
      select id_promocion from promocion_productos where id_producto = new.id_producto
    );
  end if;

  if new.estado = 'baja' and old.estado <> 'baja' then
    delete from carrito_items
    where id_producto = new.id_producto;

    update promociones
    set estado = 'cancelada'
    where estado <> 'cancelada'
      and id_promocion in (
        select id_promocion from promocion_productos where id_producto = new.id_producto
      );
  end if;
end $$

drop trigger if exists limpiar_carrito_al_cancelar_promocion $$
create trigger limpiar_carrito_al_cancelar_promocion
after update on promociones
for each row
begin
  if new.estado = 'cancelada' and old.estado <> 'cancelada' then
    delete from carrito_promociones
    where id_promocion = new.id_promocion;
  end if;
end $$

drop trigger if exists validar_fechas_al_editar_promocion $$
create trigger validar_fechas_al_editar_promocion
before update on promociones
for each row
begin
  if new.fecha_fin <= new.fecha_inicio then
    signal sqlstate '45000' set message_text = 'La fecha final debe ser posterior a la fecha de inicio';
  end if;

  if old.estado <> 'disponible'
    and new.fecha_inicio <> old.fecha_inicio
    and new.fecha_inicio < date_format(now(), '%Y-%m-%d %H:%i:00') then
    signal sqlstate '45000' set message_text = 'La fecha de inicio no puede ser anterior a la fecha y hora actual';
  end if;
end $$

drop trigger if exists cancelar_dependencias_al_eliminar_producto $$
create trigger cancelar_dependencias_al_eliminar_producto
before delete on productos
for each row
begin
  delete from carrito_items
  where id_producto = old.id_producto;

  update pedidos
  set estado = 'cancelado'
  where estado not in ('entregado', 'cancelado')
    and (
      id_pedido in (
        select id_pedido from pedido_items where id_producto = old.id_producto
      )
      or id_pedido in (
        select pp.id_pedido
        from pedido_promociones pp
        inner join promocion_productos ppr on ppr.id_promocion = pp.id_promocion
        where ppr.id_producto = old.id_producto
      )
    );

  update promociones
  set estado = 'cancelada'
  where estado <> 'cancelada'
    and id_promocion in (
      select id_promocion from (
        select id_promocion
        from promocion_productos
        where id_producto = old.id_producto
      ) tmp_promos
    );
end $$

drop trigger if exists cancelar_dependencias_al_eliminar_promocion $$
create trigger cancelar_dependencias_al_eliminar_promocion
before delete on promociones
for each row
begin
  delete from carrito_promociones
  where id_promocion = old.id_promocion;

  update pedidos
  set estado = 'cancelado'
  where estado not in ('entregado', 'cancelado')
    and id_pedido in (
      select id_pedido from pedido_promociones where id_promocion = old.id_promocion
    );
end $$

drop trigger if exists dar_de_baja_productos_al_eliminar_categoria $$
create trigger dar_de_baja_productos_al_eliminar_categoria
before delete on categorias
for each row
begin
  update productos
  set estado = 'baja'
  where estado <> 'baja'
    and id_producto in (
    select id_producto from (
      select id_producto
      from producto_categoria
      where id_categoria = old.id_categoria
    ) tmp_prods
  );
end $$
delimiter ;
