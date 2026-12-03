<?php
require_once dirname(__DIR__) . '/core/helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    responder(['error' => 'Método no permitido'], 405);
}

$sesion = obtenerSesionPhp();
$esAdmin = ($sesion !== null && $sesion['rol'] === 'admin');

if (!$esAdmin) {
    responder([
        'botonesAccion' => '',
        'panelesCreacion' => '',
        'botonesSeccion' => '',
    ]);
}

$accionesPrincipales = [
    [
        'id' => 'btn-toggle-seccion',
        'texto' => '+ Nueva sección',
        'clase' => 'px-4 py-2 rounded-xl font-bold text-sm hover:opacity-80 transition cursor-pointer',
    ],
    [
        'id' => 'btn-toggle-producto',
        'texto' => '+ Nuevo producto',
        'clase' => 'btn-ver-mas px-4 py-2 rounded-xl font-bold text-sm shadow transition cursor-pointer',
    ],
];

$accionesSeccion = [
    [
        'id' => 'btn-editar-seccion',
        'texto' => 'Editar sección',
        'clase' => 'px-3 py-1.5 rounded-lg text-xs font-bold hover:opacity-75 transition cursor-pointer',
    ],
    [
        'id' => 'btn-eliminar-seccion',
        'texto' => 'Eliminar sección',
        'clase' => 'px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 hover:opacity-75 transition cursor-pointer',
    ],
];

ob_start();
foreach ($accionesPrincipales as $btn): ?>
<button type="button" id="<?= htmlspecialchars($btn['id']) ?>" class="<?= htmlspecialchars($btn['clase']) ?>">
  <?= htmlspecialchars($btn['texto']) ?>
</button>
<?php endforeach;
$botonesAccionHtml = ob_get_clean();

ob_start();
foreach ($accionesSeccion as $btn): ?>
<button type="button" id="<?= htmlspecialchars($btn['id']) ?>" class="<?= htmlspecialchars($btn['clase']) ?>">
  <?= htmlspecialchars($btn['texto']) ?>
</button>
<?php endforeach;
$botonesSeccionHtml = ob_get_clean();

ob_start(); ?>
<section id="panel-nueva-seccion" class="hidden tarjeta rounded-2xl p-5 shadow-md">
  <h2 class="text-lg font-bold mb-3">Agregar nueva sección</h2>
  <form id="form-nueva-seccion" class="flex flex-col gap-4">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label class="block text-xs font-semibold mb-1" for="sec-nombre">Nombre</label>
        <input id="sec-nombre" name="nombre" type="text" required placeholder="Ej. Temporada"
          class="w-full rounded-xl px-3 py-2 input-tema">
      </div>
      <div>
        <label class="block text-xs font-semibold mb-1" for="sec-desc">Descripción</label>
        <input id="sec-desc" name="descripcion" type="text" placeholder="Descripción breve"
          class="w-full rounded-xl px-3 py-2 input-tema">
      </div>
    </div>
    <div>
      <span class="block text-xs font-semibold mb-1.5">Ícono de la sección</span>
      <input type="hidden" id="sec-icono" name="icono" value="coffee">
      <div id="selector-icono-nueva-seccion" class="flex flex-wrap gap-2"></div>
    </div>
    <div class="flex flex-wrap items-center gap-2.5">
      <button type="submit" class="btn-ver-mas px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer">
        Guardar sección
      </button>
      <button type="button" id="btn-reset-nueva-seccion"
        class="px-4 py-2.5 rounded-xl font-bold text-sm hover:opacity-75 transition cursor-pointer">
        Resetear
      </button>
      <button type="button" id="btn-cancelar-nueva-seccion"
        class="px-4 py-2.5 rounded-xl font-bold text-sm text-red-500 hover:opacity-75 transition cursor-pointer">
        Cancelar
      </button>
    </div>
  </form>
</section>

<section id="panel-nuevo-producto" class="hidden tarjeta rounded-2xl p-6 sm:p-8 shadow-xl mt-6">
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-xl font-bold">Agregar nuevo producto</h2>
  </div>
  <form id="form-nuevo-producto" class="flex flex-col md:flex-row items-start gap-8">
    <div class="w-full md:w-1/2 flex flex-col items-center gap-4">
      <div class="w-full flex justify-center">
        <img id="nuevo-prod-preview" src="../../../api/img/productos/placeholder.png" alt="Vista previa del producto"
          class="h-64 sm:h-72 md:h-80 w-auto max-w-full object-contain rounded-xl drop-shadow-md">
      </div>
      <div id="nuevo-prod-miniaturas" class="flex items-center justify-center gap-2.5 overflow-x-auto max-w-full py-1 px-1"></div>
      <div class="w-full flex flex-col items-center gap-2 pt-2">
        <span id="nuevo-prod-contador-fotos" class="text-xs font-semibold opacity-75">Fotos seleccionadas: 0 / 5</span>
        <label class="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer hover:opacity-80 transition">
          + Seleccionar foto(s)
          <input type="file" id="nuevo-prod-fotos" accept="image/*" multiple class="hidden">
        </label>
      </div>
    </div>

    <div class="w-full md:w-1/2 flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex-1 min-w-[140px]">
          <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="prod-categoria">Sección</label>
          <select id="prod-categoria" name="categoria" required
            class="w-full rounded-xl px-3 py-2 text-sm font-semibold input-tema"></select>
        </div>
        <div class="w-32">
          <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="prod-disponibles">Disponibles</label>
          <input id="prod-disponibles" name="disponibles" type="number" min="0" value="10" required
            class="w-full rounded-xl px-3 py-2 text-sm font-semibold input-tema">
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="prod-nombre">Nombre</label>
        <input id="prod-nombre" name="nombre" type="text" required placeholder="Ej. Mocha Blanco"
          class="w-full rounded-xl px-3 py-2 text-xl font-bold input-tema">
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-1.5">
          <span class="text-2xl font-extrabold">$</span>
          <input id="prod-precio" name="precio" type="number" step="0.01" min="1" required placeholder="55.00"
            class="w-28 rounded-xl px-3 py-2 text-xl font-extrabold input-tema">
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-lg opacity-75 font-semibold">/</span>
          <input id="prod-unidad" name="unidad_medida" type="text" value="c/u" placeholder="c/u, 350 ml..."
            class="w-28 rounded-xl px-3 py-2 text-sm font-semibold input-tema">
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="prod-desc-corta">Descripción corta</label>
        <input id="prod-desc-corta" name="descripcion" type="text" placeholder="Resumen para tarjeta"
          class="w-full rounded-xl px-3 py-2 text-sm input-tema">
      </div>

      <div>
        <label class="block text-xs font-bold uppercase tracking-wider mb-1 opacity-75" for="prod-desc-larga">Descripción larga</label>
        <textarea id="prod-desc-larga" name="descripcion_larga" rows="3" placeholder="Detalle completo del producto"
          class="w-full rounded-xl px-3 py-2 text-sm input-tema"></textarea>
      </div>

      <div class="pt-2 flex flex-wrap items-center gap-2.5">
        <button type="submit" class="btn-ver-mas px-6 py-3 rounded-xl font-bold text-sm sm:text-base shadow-md cursor-pointer">
          Crear producto
        </button>
        <button type="button" id="btn-reset-nuevo-producto"
          class="px-4 py-3 rounded-xl font-bold text-sm hover:opacity-75 transition cursor-pointer">
          Resetear
        </button>
        <button type="button" id="btn-cancelar-nuevo-producto"
          class="px-4 py-3 rounded-xl font-bold text-sm text-red-500 hover:opacity-75 transition cursor-pointer">
          Cancelar
        </button>
      </div>
    </div>
  </form>
</section>
<?php
$panelesCreacionHtml = ob_get_clean();

responder([
    'botonesAccion' => $botonesAccionHtml,
    'panelesCreacion' => $panelesCreacionHtml,
    'botonesSeccion' => $botonesSeccionHtml,
]);
