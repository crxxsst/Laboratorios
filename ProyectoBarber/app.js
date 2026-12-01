/* =====================================================================
   BARBER SHOP - app.js  (TODO el sistema en un solo archivo)
   Secciones:
     0. Configuración y conexión        4. Admin: Horarios
     1. Utilidades                      5. Admin: Citas
     2. Admin: Barberos                 6. Páginas públicas
     3. Admin: Tipos de corte/Servicios 7. Agendar cita
                                        8. Login / sesión de administrador
   ===================================================================== */
(() => {
  'use strict';

  /* ---------------------------------------------------------------
     0. CONFIGURACIÓN
     --------------------------------------------------------------- */
  const SUPABASE_URL = 'https://pukiyygdtrjzoutibbpx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_1Sh6-RnxqnXpWRobp8bk8w_FjDfzsS1';
  const BUCKET = 'imagenes';          // bucket público de Storage para las fotos
  const PASO_MINUTOS = 30;            // cada cuántos minutos se ofrece una hora de cita
  const ESTADOS_CITA = ['pendiente', 'confirmada', 'completada', 'cancelada'];
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']; // 0..6 = getDay()

  const T = {
    barbero:   { tabla: 'barberos',       id: 'id_barbero' },
    categoria: { tabla: 'categorias',     id: 'id_categoria' },
    servicio:  { tabla: 'servicios',      id: 'id_servicio' },
    cita:      { tabla: 'citas',          id: 'id_cita' },
    horario:   { tabla: 'horarios',       id: 'id_horario' },
    cliente:   { tabla: 'clientes',       id: 'id_cliente' },
    pago:      { tabla: 'pagos',          id: 'id_pago' },
    admin:     { tabla: 'administradores', id: 'id' },
  };

  if (!window.supabase) { console.error('Falta cargar supabase-js antes de app.js'); return; }
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  /* ---------------------------------------------------------------
     1. UTILIDADES
     --------------------------------------------------------------- */
  const $  = (s, r = document) => r.querySelector(s);
  const val = (id) => ($('#' + id)?.value ?? '').trim();
  const params = new URLSearchParams(location.search);

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const colones = (n) => '₡' + Number(n || 0).toLocaleString('es-CR');
  const hhmm = (t) => String(t || '').slice(0, 5);                       // "09:00:00" -> "09:00"
  const aMin = (t) => { const [h, m] = hhmm(t).split(':').map(Number); return h * 60 + m; };
  const deMin = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const hoy = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

  function aviso(texto, tipo = 'ok') {
    let caja = $('#avisos');
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'avisos';
      caja.style.cssText = 'position:fixed;top:16px;right:16px;z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:340px;';
      document.body.appendChild(caja);
    }
    const el = document.createElement('div');
    el.textContent = texto;
    el.style.cssText = `padding:12px 18px;border-radius:8px;color:#fff;font:14px sans-serif;
      box-shadow:0 4px 14px rgba(0,0,0,.35);background:${tipo === 'ok' ? '#1f9d55' : '#d64545'};`;
    caja.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }

  async function q(promesa) {
    const { data, error } = await promesa;
    if (error) { console.error(error); throw error; }
    return data;
  }

  async function subirImagen(archivo, carpeta) {
    if (!archivo || !archivo.size) return null;
    if (archivo.size > 2 * 1024 * 1024) throw new Error('La imagen supera 2 MB.');
    const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase();
    const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await db.storage.from(BUCKET).upload(ruta, archivo, { contentType: archivo.type });
    if (error) throw error;
    return db.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl;
  }

  // Maneja un botón "submit" para evitar doble clic mientras se guarda
  async function conBoton(form, fn) {
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try { await fn(); } finally { if (btn) btn.disabled = false; }
  }

  // Íconos de relleno cuando no hay foto
  const ICONO_PERSONA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
  const ICONO_TIJERA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>';

  /* ---------------------------------------------------------------
     ACCESO A DATOS (una sola vez, se reutiliza en todo el sistema)
     --------------------------------------------------------------- */
  const Barberos = {
    listar: ({ soloActivos = false } = {}) => {
      let c = db.from(T.barbero.tabla).select('*').order(T.barbero.id);
      if (soloActivos) c = c.eq('activo', true);
      return q(c);
    },
    crear: (d) => q(db.from(T.barbero.tabla).insert(d).select().single()),
    estado: (id, activo) => q(db.from(T.barbero.tabla).update({ activo }).eq(T.barbero.id, id)),
    eliminar: (id) => q(db.from(T.barbero.tabla).delete().eq(T.barbero.id, id)),
  };

  const Categorias = {
    listar: () => q(db.from(T.categoria.tabla).select('*').order('nombre')),
    crear: (d) => q(db.from(T.categoria.tabla).insert(d).select().single()),
    eliminar: (id) => q(db.from(T.categoria.tabla).delete().eq(T.categoria.id, id)),
  };

  const Servicios = {
    listar: ({ soloActivos = false } = {}) => {
      let c = db.from(T.servicio.tabla).select('*').order(T.servicio.id);
      if (soloActivos) c = c.eq('activo', true);
      return q(c);
    },
    uno: (id) => q(db.from(T.servicio.tabla).select('*').eq(T.servicio.id, id).maybeSingle()),
    crear: (d) => q(db.from(T.servicio.tabla).insert(d).select().single()),
    estado: (id, activo) => q(db.from(T.servicio.tabla).update({ activo }).eq(T.servicio.id, id)),
    eliminar: (id) => q(db.from(T.servicio.tabla).delete().eq(T.servicio.id, id)),
  };

  const Horarios = {
    listar: () => q(db.from(T.horario.tabla).select('*').order('id_barbero').order('dia_semana').order('hora_inicio')),
    delBarbero: (idBarbero) => q(db.from(T.horario.tabla).select('*').eq('id_barbero', idBarbero).eq('disponible', true)),
    crear: (d) => q(db.from(T.horario.tabla).insert(d).select().single()),
    estado: (id, disponible) => q(db.from(T.horario.tabla).update({ disponible }).eq(T.horario.id, id)),
    eliminar: (id) => q(db.from(T.horario.tabla).delete().eq(T.horario.id, id)),
  };

  const Citas = {
    listar: () => q(db.from(T.cita.tabla).select('*').order('fecha', { ascending: false }).order('hora', { ascending: false })),
    estado: (id, estado) => q(db.from(T.cita.tabla).update({ estado }).eq(T.cita.id, id)),
    eliminar: (id) => q(db.from(T.cita.tabla).delete().eq(T.cita.id, id)),
    // Funciones SQL (ver setup.sql): permiten agendar sin exponer datos de otros clientes
    horasOcupadas: (idBarbero, fecha) => q(db.rpc('horas_ocupadas', { p_barbero: idBarbero, p_fecha: fecha })),
    agendar: (p) => q(db.rpc('crear_cita', p)),
  };

  const Clientes = { listar: () => q(db.from(T.cliente.tabla).select('*')) };
  const Pagos = {
    deCita: (id) => q(db.from(T.pago.tabla).select('id_pago').eq('id_cita', id)),
    crear: (d) => q(db.from(T.pago.tabla).insert(d)),
  };

  /* ---------------------------------------------------------------
     2. ADMIN: BARBEROS
     --------------------------------------------------------------- */
  function initAdminBarberos() {
    const form = $('#form-barbero'), tbody = $('#tabla-barberos');
    if (!form || !tbody) return;

    async function pintar() {
      try {
        const lista = await Barberos.listar();
        llenarSelectBarberos(lista);
        tbody.innerHTML = lista.length ? lista.map(b => `
          <tr>
            <td>${b.imagen_url ? `<img src="${esc(b.imagen_url)}" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover">` : '—'}</td>
            <td>${esc(b.nombre)} ${esc(b.apellidos)}</td>
            <td>${esc(b.especialidad)}</td>
            <td>${esc(b.telefono)}</td>
            <td>
              <button type="button" data-accion="estado" data-id="${b[T.barbero.id]}" data-activo="${b.activo}">${b.activo ? 'Desactivar' : 'Activar'}</button>
              <button type="button" class="secundario" data-accion="borrar" data-id="${b[T.barbero.id]}">Eliminar</button>
            </td>
          </tr>`).join('')
          : '<tr><td colspan="5" class="vacio">Aún no hay barberos registrados.</td></tr>';
      } catch (e) { tbody.innerHTML = `<tr><td colspan="5" class="vacio">Error al cargar: ${esc(e.message)}</td></tr>`; }
    }
    initAdminBarberos.refrescar = pintar;

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      conBoton(form, async () => {
        try {
          const imagen_url = await subirImagen($('#b-foto').files[0], 'barberos');
          await Barberos.crear({
            nombre: val('b-nombre'), apellidos: val('b-apellidos'),
            especialidad: val('b-especialidad'), telefono: val('b-telefono'),
            imagen_url, activo: true,
          });
          form.reset(); aviso('Barbero agregado'); pintar();
        } catch (e) { aviso('No se pudo guardar: ' + e.message, 'error'); }
      });
    });

    tbody.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button[data-accion]');
      if (!b) return;
      try {
        if (b.dataset.accion === 'estado') {
          await Barberos.estado(b.dataset.id, b.dataset.activo !== 'true'); aviso('Estado actualizado');
        } else {
          if (!confirm('¿Eliminar este barbero?')) return;
          await Barberos.eliminar(b.dataset.id); aviso('Barbero eliminado');
        }
        pintar();
      } catch (e) { aviso('Error (¿tiene citas u horarios asociados?): ' + e.message, 'error'); }
    });
    pintar();
  }

  function llenarSelectBarberos(lista, selector = '#h-barbero', placeholder = 'Selecciona un barbero') {
    const sel = $(selector);
    if (!sel) return;
    const actual = sel.value;
    sel.innerHTML = `<option value="">${placeholder}</option>` +
      lista.filter(b => b.activo).map(b =>
        `<option value="${b[T.barbero.id]}">${esc(b.nombre)} ${esc(b.apellidos)}</option>`).join('');
    sel.value = actual;
  }

  /* ---------------------------------------------------------------
     3. ADMIN: TIPOS DE CORTE Y SERVICIOS
     --------------------------------------------------------------- */
  function llenarSelectCategorias(lista) {
    const sel = $('#s-categoria');
    if (!sel) return;
    const actual = sel.value;
    sel.innerHTML = '<option value="">Selecciona un tipo de corte</option>' +
      lista.map(c => `<option value="${c[T.categoria.id]}">${esc(c.nombre)}</option>`).join('');
    sel.value = actual;
  }

  function initAdminCategorias() {
    const form = $('#form-categoria'), tbody = $('#tabla-categorias');
    if (!form || !tbody) return;

    async function pintar() {
      try {
        const lista = await Categorias.listar();
        llenarSelectCategorias(lista);
        tbody.innerHTML = lista.length ? lista.map(c => `
          <tr>
            <td>${esc(c.nombre)}</td><td>${esc(c.descripcion)}</td>
            <td><button type="button" class="secundario" data-id="${c[T.categoria.id]}">Eliminar</button></td>
          </tr>`).join('')
          : '<tr><td colspan="3" class="vacio">Aún no hay tipos de cortes registrados.</td></tr>';
      } catch (e) { tbody.innerHTML = `<tr><td colspan="3" class="vacio">Error al cargar: ${esc(e.message)}</td></tr>`; }
    }

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      conBoton(form, async () => {
        try {
          await Categorias.crear({ nombre: val('c-nombre'), descripcion: val('c-descripcion'), activo: true });
          form.reset(); aviso('Tipo de corte agregado'); pintar();
        } catch (e) { aviso('No se pudo guardar: ' + e.message, 'error'); }
      });
    });

    tbody.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button[data-id]');
      if (!b || !confirm('¿Eliminar este tipo de corte?')) return;
      try { await Categorias.eliminar(b.dataset.id); aviso('Tipo de corte eliminado'); pintar(); initAdminServicios.refrescar?.(); }
      catch (e) { aviso('No se pudo eliminar (¿tiene servicios asociados?): ' + e.message, 'error'); }
    });
    pintar();
  }

  function initAdminServicios() {
    const form = $('#form-servicio'), tbody = $('#tabla-servicios');
    if (!form || !tbody) return;

    async function pintar() {
      try {
        const [lista, cats] = await Promise.all([Servicios.listar(), Categorias.listar()]);
        llenarSelectCategorias(cats);
        const nombreCat = Object.fromEntries(cats.map(c => [c[T.categoria.id], c.nombre]));
        tbody.innerHTML = lista.length ? lista.map(s => `
          <tr>
            <td>${s.imagen_url ? `<img src="${esc(s.imagen_url)}" alt="" style="width:56px;height:56px;border-radius:8px;object-fit:cover">` : '—'}</td>
            <td>${esc(s.nombre)}</td>
            <td>${esc(nombreCat[s.id_categoria] || '—')}</td>
            <td>${colones(s.precio)}</td>
            <td>${esc(s.duracion_minutos)} min</td>
            <td>
              <button type="button" data-accion="estado" data-id="${s[T.servicio.id]}" data-activo="${s.activo}">${s.activo ? 'Desactivar' : 'Activar'}</button>
              <button type="button" class="secundario" data-accion="borrar" data-id="${s[T.servicio.id]}">Eliminar</button>
            </td>
          </tr>`).join('')
          : '<tr><td colspan="6" class="vacio">Aún no hay servicios registrados.</td></tr>';
      } catch (e) { tbody.innerHTML = `<tr><td colspan="6" class="vacio">Error al cargar: ${esc(e.message)}</td></tr>`; }
    }
    initAdminServicios.refrescar = pintar;

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      conBoton(form, async () => {
        try {
          const imagen_url = await subirImagen($('#s-imagen').files[0], 'servicios');
          await Servicios.crear({
            id_categoria: Number(val('s-categoria')), nombre: val('s-nombre'),
            descripcion: val('s-descripcion'), imagen_url,
            precio: Number(val('s-precio')), duracion_minutos: Number(val('s-duracion')), activo: true,
          });
          form.reset(); aviso('Servicio agregado'); pintar();
        } catch (e) { aviso('No se pudo guardar: ' + e.message, 'error'); }
      });
    });

    tbody.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button[data-accion]');
      if (!b) return;
      try {
        if (b.dataset.accion === 'estado') { await Servicios.estado(b.dataset.id, b.dataset.activo !== 'true'); aviso('Estado actualizado'); }
        else {
          if (!confirm('¿Eliminar este servicio?')) return;
          await Servicios.eliminar(b.dataset.id); aviso('Servicio eliminado');
        }
        pintar();
      } catch (e) { aviso('Error (¿tiene citas asociadas?): ' + e.message, 'error'); }
    });
    pintar();
  }

  /* ---------------------------------------------------------------
     4. ADMIN: HORARIOS   (dia_semana: 0=Domingo ... 6=Sábado)
     --------------------------------------------------------------- */
  function initAdminHorarios() {
    const form = $('#form-horario'), tbody = $('#tabla-horarios');
    if (!form || !tbody) return;

    async function pintar() {
      try {
        const [lista, barberos] = await Promise.all([Horarios.listar(), Barberos.listar()]);
        llenarSelectBarberos(barberos);
        const nombre = Object.fromEntries(barberos.map(b => [b[T.barbero.id], `${b.nombre} ${b.apellidos}`]));
        tbody.innerHTML = lista.length ? lista.map(h => `
          <tr>
            <td>${esc(nombre[h.id_barbero] || '—')}</td>
            <td>${DIAS[h.dia_semana] ?? h.dia_semana}</td>
            <td>${hhmm(h.hora_inicio)}</td><td>${hhmm(h.hora_fin)}</td>
            <td>
              <button type="button" data-accion="estado" data-id="${h[T.horario.id]}" data-activo="${h.disponible}">${h.disponible ? 'Desactivar' : 'Activar'}</button>
              <button type="button" class="secundario" data-accion="borrar" data-id="${h[T.horario.id]}">Eliminar</button>
            </td>
          </tr>`).join('')
          : '<tr><td colspan="5" class="vacio">Aún no hay horarios registrados.</td></tr>';
      } catch (e) { tbody.innerHTML = `<tr><td colspan="5" class="vacio">Error al cargar: ${esc(e.message)}</td></tr>`; }
    }

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (aMin(val('h-fin')) <= aMin(val('h-inicio'))) { aviso('La hora de fin debe ser mayor a la de inicio', 'error'); return; }
      conBoton(form, async () => {
        try {
          await Horarios.crear({
            id_barbero: Number(val('h-barbero')), dia_semana: Number(val('h-dia')),
            hora_inicio: val('h-inicio'), hora_fin: val('h-fin'), disponible: true,
          });
          aviso('Horario agregado'); pintar();
        } catch (e) { aviso('No se pudo guardar: ' + e.message, 'error'); }
      });
    });

    tbody.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button[data-accion]');
      if (!b) return;
      try {
        if (b.dataset.accion === 'estado') { await Horarios.estado(b.dataset.id, b.dataset.activo !== 'true'); aviso('Estado actualizado'); }
        else { if (!confirm('¿Eliminar este horario?')) return; await Horarios.eliminar(b.dataset.id); aviso('Horario eliminado'); }
        pintar();
      } catch (e) { aviso('Error: ' + e.message, 'error'); }
    });
    pintar();
  }

  /* ---------------------------------------------------------------
     5. ADMIN: CITAS
     --------------------------------------------------------------- */
  function initAdminCitas() {
    const tbody = $('#tabla-citas');
    if (!tbody) return;

    async function pintar() {
      try {
        const [citas, barberos, servicios, clientes] =
          await Promise.all([Citas.listar(), Barberos.listar(), Servicios.listar(), Clientes.listar()]);
        const mapa = (arr, id) => Object.fromEntries(arr.map(x => [x[id], x]));
        const B = mapa(barberos, T.barbero.id), S = mapa(servicios, T.servicio.id), C = mapa(clientes, T.cliente.id);
        tbody.innerHTML = citas.length ? citas.map(c => {
          const cl = C[c.id_cliente] || {}, ba = B[c.id_barbero] || {}, se = S[c.id_servicio] || {};
          return `
          <tr>
            <td>${esc(c.fecha)}</td><td>${hhmm(c.hora)}</td>
            <td>${esc(cl.nombre || '—')}</td>
            <td>${esc(cl.telefono || '')}<br><small>${esc(cl.correo || '')}</small></td>
            <td>${esc(ba.nombre || '—')} ${esc(ba.apellidos || '')}</td>
            <td>${esc(se.nombre || '—')}<br><small>${colones(se.precio)}</small></td>
            <td>${esc(c.metodo_pago_previsto || '')}</td>
            <td><select data-estado="${c[T.cita.id]}">
              ${ESTADOS_CITA.map(e => `<option ${e === c.estado ? 'selected' : ''}>${e}</option>`).join('')}
            </select></td>
            <td><button type="button" class="secundario" data-borrar="${c[T.cita.id]}">Eliminar</button></td>
          </tr>`;
        }).join('') : '<tr><td colspan="9" class="vacio">Aún no hay citas agendadas.</td></tr>';
        tbody._citas = Object.fromEntries(citas.map(c => [c[T.cita.id], c]));
        tbody._servicios = S;
      } catch (e) { tbody.innerHTML = `<tr><td colspan="9" class="vacio">Error al cargar: ${esc(e.message)}</td></tr>`; }
    }

    tbody.addEventListener('change', async (ev) => {
      const sel = ev.target.closest('select[data-estado]');
      if (!sel) return;
      const id = sel.dataset.estado;
      try {
        await Citas.estado(id, sel.value);
        // Al completar la cita se registra el pago (si todavía no existe)
        if (sel.value === 'completada') {
          const cita = tbody._citas?.[id];
          if ((await Pagos.deCita(id)).length === 0 && cita) {
            await Pagos.crear({
              id_cita: Number(id), monto: tbody._servicios?.[cita.id_servicio]?.precio ?? 0,
              fecha_pago: hoy(), metodo_pago: cita.metodo_pago_previsto || 'Efectivo', estado: 'pagado',
            });
          }
        }
        aviso('Cita actualizada');
      } catch (e) { aviso('Error: ' + e.message, 'error'); pintar(); }
    });

    tbody.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button[data-borrar]');
      if (!b || !confirm('¿Eliminar esta cita?')) return;
      try { await Citas.eliminar(b.dataset.borrar); aviso('Cita eliminada'); pintar(); }
      catch (e) { aviso('Error: ' + e.message, 'error'); }
    });
    pintar();
  }

  /* ---------------------------------------------------------------
     6. PÁGINAS PÚBLICAS
     --------------------------------------------------------------- */

  // index.html: el "registro" guarda los datos en el navegador y se usan al agendar
  function initRegistroCliente() {
    const form = $('#form-cliente');
    if (!form) return;
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      try {
        localStorage.setItem('cliente', JSON.stringify({
          nombre: val('nombre'), correo: val('email'), telefono: val('telefono'),
        }));
      } catch (_) { /* sin almacenamiento: se pedirán los datos al agendar */ }
      location.href = 'barberos.html';
    });
  }

  // barberos.html
  async function initPublicoBarberos() {
    const cont = $('#lista-barberos');
    if (!cont) return;
    try {
      const lista = await Barberos.listar({ soloActivos: true });
      cont.innerHTML = lista.length ? lista.map(b => `
        <article class="tarjeta">
          ${b.imagen_url
            ? `<img src="${esc(b.imagen_url)}" class="foto-barbero" alt="${esc(b.nombre)}">`
            : `<div class="foto-barbero">${ICONO_PERSONA}</div>`}
          <h2>${esc(b.nombre)} ${esc(b.apellidos)}</h2>
          <p>Especialidad: ${esc(b.especialidad)}</p>
          <a href="servicios.html?barbero=${b[T.barbero.id]}"><button>Seleccionar</button></a>
        </article>`).join('')
        : '<p>Por ahora no hay barberos disponibles.</p>';
    } catch (e) { cont.innerHTML = `<p>No se pudieron cargar los barberos: ${esc(e.message)}</p>`; }
  }

  // servicios.html
  async function initPublicoServicios() {
    const cont = $('#lista-servicios');
    if (!cont) return;
    const barbero = params.get('barbero');
    const extra = barbero ? `&barbero=${encodeURIComponent(barbero)}` : '';
    try {
      const [cats, servs] = await Promise.all([Categorias.listar(), Servicios.listar({ soloActivos: true })]);
      const html = cats.filter(c => c.activo !== false).map(c => {
        const delTipo = servs.filter(s => s.id_categoria === c[T.categoria.id]);
        if (!delTipo.length) return '';
        return `<h2>${esc(c.nombre)}</h2><section class="tarjetas">` + delTipo.map(s => `
          <article class="tarjeta">
            ${s.imagen_url
              ? `<img src="${esc(s.imagen_url)}" class="foto-corte" alt="${esc(s.nombre)}">`
              : `<div class="foto-corte">${ICONO_TIJERA}</div>`}
            <h3>${esc(s.nombre)}</h3>
            <p>${esc(s.descripcion)}</p>
            <p>Precio: ${colones(s.precio)}</p>
            <p>Duración: ${esc(s.duracion_minutos)} minutos</p>
            <a href="detalle.html?id=${s[T.servicio.id]}${extra}"><button>Ver detalles</button></a>
          </article>`).join('') + '</section>';
      }).join('');
      cont.innerHTML = html || '<p>Por ahora no hay servicios disponibles.</p>';
    } catch (e) { cont.innerHTML = `<p>No se pudieron cargar los servicios: ${esc(e.message)}</p>`; }
  }

  // detalle.html
  async function initPublicoDetalle() {
    const cont = $('#detalle-servicio');
    if (!cont) return;
    const id = params.get('id'), barbero = params.get('barbero');
    try {
      const s = id ? await Servicios.uno(id) : null;
      if (!s) { cont.innerHTML = '<p>No se encontró el servicio.</p><a href="servicios.html">Volver al catálogo</a>'; return; }
      document.title = s.nombre;
      const qs = `servicio=${s[T.servicio.id]}` + (barbero ? `&barbero=${encodeURIComponent(barbero)}` : '');
      cont.innerHTML = `
        ${s.imagen_url ? `<img src="${esc(s.imagen_url)}" class="foto-corte" alt="${esc(s.nombre)}">` : ''}
        <h2>${esc(s.nombre)}</h2>
        <p>${esc(s.descripcion)}</p>
        <p><strong>Precio:</strong> ${colones(s.precio)}</p>
        <p><strong>Duración:</strong> ${esc(s.duracion_minutos)} minutos</p>
        <a href="citas.html?${qs}">Agendar cita</a>
        <a href="servicios.html${barbero ? '?barbero=' + encodeURIComponent(barbero) : ''}">Volver al catálogo</a>`;
    } catch (e) { cont.innerHTML = `<p>Error al cargar: ${esc(e.message)}</p>`; }
  }

  /* ---------------------------------------------------------------
     7. AGENDAR CITA  (citas.html)
     --------------------------------------------------------------- */
  async function initAgendar() {
    const form = $('#form-cita');
    if (!form) return;
    const selB = $('#c-barbero'), selS = $('#c-servicio'), fecha = $('#c-fecha'), selH = $('#c-hora'), resumen = $('#c-resumen');
    let servicios = [];

    fecha.min = hoy();

    // Datos del cliente guardados en el registro del inicio
    try {
      const c = JSON.parse(localStorage.getItem('cliente') || 'null');
      if (c) { $('#c-nombre').value = c.nombre || ''; $('#c-correo').value = c.correo || ''; $('#c-telefono').value = c.telefono || ''; }
    } catch (_) {}

    try {
      const [barberos, servs] = await Promise.all([Barberos.listar({ soloActivos: true }), Servicios.listar({ soloActivos: true })]);
      servicios = servs;
      selB.innerHTML = '<option value="">Selecciona un barbero</option>' +
        barberos.map(b => `<option value="${b[T.barbero.id]}">${esc(b.nombre)} ${esc(b.apellidos)}</option>`).join('');
      selS.innerHTML = '<option value="">Selecciona un servicio</option>' +
        servs.map(s => `<option value="${s[T.servicio.id]}">${esc(s.nombre)} - ${colones(s.precio)}</option>`).join('');
      if (params.get('barbero')) selB.value = params.get('barbero');
      if (params.get('servicio')) selS.value = params.get('servicio');
    } catch (e) { aviso('No se pudieron cargar los datos: ' + e.message, 'error'); }

    const servicioActual = () => servicios.find(s => String(s[T.servicio.id]) === selS.value);

    function pintarResumen() {
      const s = servicioActual();
      resumen.innerHTML = s
        ? `<p>Servicio seleccionado: ${esc(s.nombre)} (${esc(s.duracion_minutos)} min)</p><p>Total: ${colones(s.precio)}</p>`
        : '<p>Selecciona un servicio para ver el total.</p>';
    }

    // Calcula las horas libres: horario del barbero ese día, menos citas ya tomadas
    async function cargarHoras() {
      const s = servicioActual();
      selH.innerHTML = '<option value="">Selecciona una hora</option>';
      if (!selB.value || !fecha.value || !s) return;
      selH.innerHTML = '<option value="">Cargando horas...</option>';
      try {
        const dia = new Date(fecha.value + 'T00:00:00').getDay();
        const [horarios, ocupadas, todos] = await Promise.all([
          Horarios.delBarbero(selB.value),
          Citas.horasOcupadas(Number(selB.value), fecha.value),
          Servicios.listar(),
        ]);
        const dur = Object.fromEntries(todos.map(x => [x[T.servicio.id], x.duracion_minutos]));
        const bloques = (ocupadas || []).map(o => [aMin(o.hora), aMin(o.hora) + (o.duracion || dur[o.id_servicio] || PASO_MINUTOS)]);
        const ahora = new Date(); const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
        const libres = new Set();
        horarios.filter(h => h.dia_semana === dia).forEach(h => {
          for (let t = aMin(h.hora_inicio); t + s.duracion_minutos <= aMin(h.hora_fin); t += PASO_MINUTOS) {
            const choca = bloques.some(([a, b]) => t < b && t + s.duracion_minutos > a);
            const pasada = fecha.value === hoy() && t <= minAhora;
            if (!choca && !pasada) libres.add(t);
          }
        });
        const orden = [...libres].sort((a, b) => a - b);
        selH.innerHTML = orden.length
          ? '<option value="">Selecciona una hora</option>' + orden.map(t => `<option value="${deMin(t)}">${deMin(t)}</option>`).join('')
          : '<option value="">No hay horas disponibles ese día</option>';
      } catch (e) { selH.innerHTML = '<option value="">Error al cargar horas</option>'; aviso(e.message, 'error'); }
    }

    [selB, fecha].forEach(el => el.addEventListener('change', cargarHoras));
    selS.addEventListener('change', () => { pintarResumen(); cargarHoras(); });
    pintarResumen();
    if (selB.value && selS.value && fecha.value) cargarHoras();

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!selH.value) { aviso('Selecciona una hora disponible', 'error'); return; }
      conBoton(form, async () => {
        try {
          await Citas.agendar({
            p_nombre: val('c-nombre'), p_correo: val('c-correo'), p_telefono: val('c-telefono'),
            p_id_barbero: Number(selB.value), p_id_servicio: Number(selS.value),
            p_fecha: fecha.value, p_hora: selH.value,
            p_pago: val('c-pago'), p_obs: val('c-obs'),
          });
          try {
            localStorage.setItem('cliente', JSON.stringify({ nombre: val('c-nombre'), correo: val('c-correo'), telefono: val('c-telefono') }));
          } catch (_) {}
          form.innerHTML = `<h2>¡Cita confirmada!</h2>
            <p>Te esperamos el ${esc(fecha.value)} a las ${esc(selH.value)}.</p>
            <a href="index.html"><button type="button">Volver al inicio</button></a>`;
        } catch (e) { aviso('No se pudo agendar: ' + e.message, 'error'); cargarHoras(); }
      });
    });
  }

  /* ---------------------------------------------------------------
     8. LOGIN Y SESIÓN DE ADMINISTRADOR (Supabase Auth + tabla administradores)
     --------------------------------------------------------------- */
  async function esAdmin() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return false;
    const { data } = await db.from(T.admin.tabla).select('id').eq('id', session.user.id).maybeSingle();
    return !!data;
  }

  function initLogin() {
    const form = $('#form-login');
    if (!form) return;
    esAdmin().then(ok => { if (ok) location.href = 'admin.html'; });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      conBoton(form, async () => {
        try {
          const { error } = await db.auth.signInWithPassword({ email: val('correo'), password: $('#contrasena').value });
          if (error) throw error;
          if (!(await esAdmin())) {
            await db.auth.signOut();
            throw new Error('Esta cuenta no es de administrador.');
          }
          location.href = 'admin.html';
        } catch (e) { aviso('No se pudo ingresar: ' + e.message, 'error'); }
      });
    });
  }

  async function initAdmin() {
    if (!$('#panel-admin')) return;
    if (!(await esAdmin())) { location.replace('login.html'); return; }
    $('#panel-admin').hidden = false;
    $('#cerrar-sesion')?.addEventListener('click', async (ev) => {
      ev.preventDefault();
      await db.auth.signOut();
      location.href = 'index.html';
    });
    initAdminBarberos();
    initAdminServicios();     // antes que categorías (define su refrescar)
    initAdminCategorias();
    initAdminHorarios();
    initAdminCitas();
  }

  /* ---------------------------------------------------------------
     ARRANQUE: cada página activa solo lo que le corresponde
     --------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initRegistroCliente();
    initPublicoBarberos();
    initPublicoServicios();
    initPublicoDetalle();
    initAgendar();
    initLogin();
    initAdmin();
  });

  window.App = { db, T, Barberos, Categorias, Servicios, Horarios, Citas };
})();

