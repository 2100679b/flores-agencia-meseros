// whatsapp.js - Enlaces de WhatsApp y formulario de contacto (validación + sugerencias de ubicación)

document.addEventListener('DOMContentLoaded', () => {
    // Números del negocio: el cliente elige a cuál escribir
    const NUMEROS = [
        { numero: "524433514415", texto: "443 351 4415", nombre: "Maritza" },
        { numero: "524432644814", texto: "443 264 4814", nombre: "Mario" }
    ];

    // Cambia "Hola, ..." por "Hola Maritza, ..." / "Hola Mario, ..." según a quién se escriba
    function personalizar(mensaje, nombre) {
        return mensaje.replace(/^Hola( [^,\n]*)?,/, `Hola ${nombre},`);
    }
    const MENSAJE_AMABLE = "Hola, quiero contratar su servicio";
    const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
                   "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

    // Plazo máximo para agendar (en días a partir de hoy). Cambia este número si quieres ampliarlo.
    const DIAS_MAXIMOS = 14;




    // Estados y países que NO se atienden (se comparan con los últimos datos de la dirección)
    const FUERA_DE_ZONA = [
        "aguascalientes", "baja california", "baja california sur", "campeche", "chiapas", "chihuahua",
        "ciudad de mexico", "cdmx", "coahuila", "colima", "durango", "estado de mexico", "edomex",
        "guanajuato", "guerrero", "jalisco", "nayarit", "nuevo leon", "oaxaca", "puebla", "queretaro",
        "quintana roo", "san luis potosi", "sinaloa", "sonora", "tabasco", "tamaulipas", "tlaxcala",
        "veracruz", "yucatan", "zacatecas", "china", "estados unidos", "usa", "eeuu", "canada",
        "espana", "francia", "alemania", "japon", "colombia", "argentina", "peru", "brasil"
    ];

    const normalizar = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    // 1. Todos los enlaces de WhatsApp sin mensaje abren el chat con el saludo
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach(enlace => {
        const href = enlace.getAttribute('href');
        if (!href.includes('?text=')) {
            const persona = NUMEROS.find(n => href.includes('wa.me/' + n.numero));
            const saludo = (enlace.hasAttribute('data-directo') && persona)
                ? personalizar(MENSAJE_AMABLE, persona.nombre)
                : MENSAJE_AMABLE;
            enlace.setAttribute('href', `${href}?text=${encodeURIComponent(saludo)}`);
        }
    });

    // 2. Selector de número: al tocar cualquier botón de WhatsApp, el cliente elige a cuál número escribir
    let selectorAbierto = null;
    let focoPrevio = null;

    function cerrarSelector() {
        if (!selectorAbierto) return;
        selectorAbierto.remove();
        selectorAbierto = null;
        document.body.classList.remove('modal-open');
        document.removeEventListener('keydown', teclaSelector);
        if (focoPrevio && focoPrevio.focus) focoPrevio.focus();
    }

    function teclaSelector(e) {
        if (e.key === 'Escape') {
            cerrarSelector();
        } else if (e.key === 'Tab' && selectorAbierto) {
            const enfocables = selectorAbierto.querySelectorAll('button, a[href]');
            if (!enfocables.length) return;
            const primero = enfocables[0];
            const ultimo = enfocables[enfocables.length - 1];
            if (e.shiftKey && document.activeElement === primero) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primero.focus();
            }
        }
    }

    function abrirSelector(mensaje, titulo) {
        cerrarSelector();
        focoPrevio = document.activeElement;

        const capa = document.createElement('div');
        capa.className = 'wa-chooser';
        capa.setAttribute('role', 'dialog');
        capa.setAttribute('aria-modal', 'true');
        capa.setAttribute('aria-labelledby', 'wa-chooser-title');
        capa.innerHTML =
            '<div class="wa-chooser-box">' +
                '<button type="button" class="wa-chooser-close" aria-label="Cerrar">&times;</button>' +
                '<h3 id="wa-chooser-title"></h3>' +
                '<p>Elige con quién quieres hablar:</p>' +
                '<div class="wa-chooser-options"></div>' +
            '</div>';
        capa.querySelector('h3').textContent = titulo || '¿Con quién quieres hablar?';

        const opciones = capa.querySelector('.wa-chooser-options');
        NUMEROS.forEach(n => {
            const a = document.createElement('a');
            a.className = 'btn btn-whatsapp wa-' + n.nombre.toLowerCase();
            a.href = `https://wa.me/${n.numero}?text=${encodeURIComponent(personalizar(mensaje, n.nombre))}`;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = 'Escribirle a ' + n.nombre;
            a.title = n.texto;
            a.addEventListener('click', () => setTimeout(cerrarSelector, 150));
            opciones.appendChild(a);
        });

        capa.querySelector('.wa-chooser-close').addEventListener('click', cerrarSelector);
        capa.addEventListener('click', (e) => {
            if (e.target === capa) cerrarSelector();
        });

        document.body.appendChild(capa);
        document.body.classList.add('modal-open');
        document.addEventListener('keydown', teclaSelector);
        selectorAbierto = capa;
        capa.querySelector('.btn').focus();
    }

    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        const enlace = e.target.closest('a[href^="https://wa.me/"]');
        // Los enlaces dentro del selector o con un número específico (data-directo) abren directo
        if (!enlace || enlace.closest('.wa-chooser') || enlace.hasAttribute('data-directo')) return;
        e.preventDefault();
        let mensaje = MENSAJE_AMABLE;
        try {
            mensaje = new URL(enlace.href).searchParams.get('text') || MENSAJE_AMABLE;
        } catch (error) { /* se usa el saludo por defecto */ }
        abrirSelector(mensaje);
    });

    // 3. Formulario de contacto
    const form = document.getElementById('contact-form');
    if (!form) return;

    const campos = {
        nombre: document.getElementById('nombre'),
        telefono: document.getElementById('telefono'),
        email: document.getElementById('email'),
        fecha: document.getElementById('fecha'),
        lugar: document.getElementById('lugar'),
        mensaje: document.getElementById('mensaje')
    };
    const estado = document.getElementById('form-status');

    // ---------- Utilidades de fecha (hora local del visitante) ----------
    const dosDigitos = (n) => String(n).padStart(2, '0');
    const aTexto = (d) => `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;

    function fechasLimite() {
        const hoy = new Date();
        const max = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + DIAS_MAXIMOS);
        return { hoy: aTexto(hoy), max: aTexto(max) };
    }

    function fechaLegible(valor) {
        const [a, m, d] = valor.split('-').map(Number);
        return `${d} de ${MESES[m - 1]} de ${a}`;
    }

    // El calendario solo permite fechas desde hoy hasta dentro de DIAS_MAXIMOS días
    function actualizarLimites() {
        const { hoy, max } = fechasLimite();
        campos.fecha.min = hoy;
        campos.fecha.max = max;
        const pista = document.getElementById('hint-fecha');
        if (pista) {
            pista.textContent = `Disponible desde hoy hasta el ${fechaLegible(max)}.`;
        }
    }
    actualizarLimites();

    // ---------- Ubicación: solo se rechazan lugares que terminan en otro estado o país ----------
    function esFueraDeZona(texto) {
        const segmentos = normalizar(texto).split(',').map(t => t.trim()).filter(Boolean);
        while (segmentos.length && segmentos[segmentos.length - 1] === 'mexico') segmentos.pop();
        return segmentos.slice(-2).some(t => FUERA_DE_ZONA.includes(t));
    }

    // ---------- Validadores: devuelven '' si es válido, o el mensaje de error ----------
    function validarNombre() {
        const v = campos.nombre.value.trim().replace(/\s+/g, ' ');
        if (!v) return 'Escribe tu nombre completo.';
        if (v.length < 3) return 'El nombre es demasiado corto.';
        if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(v)) return 'El nombre solo puede llevar letras y espacios.';
        if ((v.match(/\p{L}/gu) || []).length < 3) return 'Escribe tu nombre completo.';
        return '';
    }

    function limpiarTelefono(valor) {
        let t = valor.replace(/[\s().-]/g, '');
        if (t.startsWith('+52')) t = t.slice(3);
        else if (t.startsWith('52') && t.length === 12) t = t.slice(2);
        return t;
    }

    function validarTelefono() {
        const v = campos.telefono.value.trim();
        if (!v) return 'Escribe tu teléfono o WhatsApp.';
        const t = limpiarTelefono(v);
        if (!/^\d{10}$/.test(t) || /^(\d)\1{9}$/.test(t)) {
            return 'Escribe un teléfono válido de 10 dígitos (ej. 4433514415).';
        }
        return '';
    }

    function validarEmail() {
        const v = campos.email.value.trim();
        if (!v) return ''; // Es opcional
        if (v.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
            return 'Escribe un correo válido (ej. nombre@correo.com) o déjalo vacío.';
        }
        return '';
    }

    function validarFecha() {
        const v = campos.fecha.value;
        const { hoy, max } = fechasLimite();
        if (!v) {
            if (campos.fecha.validity.badInput) {
                return 'La fecha no es válida. Elige una fecha del calendario.';
            }
            return 'Elige la fecha de tu evento.';
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
            return 'La fecha no es válida. Elige una fecha del calendario.';
        }
        if (v < hoy) {
            return `Esa fecha ya pasó. Hoy es ${fechaLegible(hoy)}; elige una fecha a partir de hoy.`;
        }
        if (v > max) {
            return `Por ahora solo agendamos eventos dentro de las próximas 2 semanas (hasta el ${fechaLegible(max)}). Elige una fecha dentro de ese rango.`;
        }
        return '';
    }

    function validarLugar() {
        const v = campos.lugar.value.trim();
        if (!v) return 'Escribe el nombre del salón o la dirección del evento.';
        if (v.length < 5) return 'Escribe un poco más: nombre del salón o dirección completa.';
        if (v.length > 150) return 'La ubicación es demasiado larga (máximo 150 caracteres).';
        if (esFueraDeZona(v)) {
            return 'Por ahora solo atendemos eventos en Michoacán de Ocampo. Revisa la ubicación que escribiste.';
        }
        return '';
    }

    function validarMensaje() {
        const v = campos.mensaje.value.trim();
        if (!v) return 'Cuéntanos los detalles de tu evento (meseros, loza, mobiliario, invitados...).';
        if (v.length < 10) return 'Agrega un poco más de detalle (mínimo 10 caracteres).';
        if (v.length > 500) return 'Los detalles son demasiado largos (máximo 500 caracteres).';
        return '';
    }

    const validadores = {
        nombre: validarNombre,
        telefono: validarTelefono,
        email: validarEmail,
        fecha: validarFecha,
        lugar: validarLugar,
        mensaje: validarMensaje
    };

    // ---------- Mostrar / quitar errores ----------
    function mostrarError(clave, mensaje) {
        const campo = campos[clave];
        const caja = document.getElementById('err-' + clave);
        if (mensaje) {
            campo.setAttribute('aria-invalid', 'true');
            if (caja) {
                caja.textContent = mensaje;
                caja.classList.add('show');
            }
        } else {
            campo.removeAttribute('aria-invalid');
            if (caja) {
                caja.textContent = '';
                caja.classList.remove('show');
            }
        }
        return mensaje;
    }

    function validarCampo(clave) {
        return mostrarError(clave, validadores[clave]());
    }

    // Validar al salir del campo y corregir en vivo cuando ya hay error
    Object.keys(campos).forEach(clave => {
        const campo = campos[clave];
        campo.addEventListener('blur', () => {
            if (campo.value.trim() !== '' || campo.hasAttribute('aria-invalid')) validarCampo(clave);
        });
        const reValidar = () => {
            if (campo.hasAttribute('aria-invalid')) validarCampo(clave);
        };
        campo.addEventListener('input', reValidar);
        campo.addEventListener('change', reValidar);
    });

    // Enlace de Google Maps: se busca el texto escrito, acotado a Michoacán
    function enlaceMapa(lugar) {
        const base = 'https://www.google.com/maps/search/?api=1&query=';
        const yaDiceMich = /michoac|(^|[^a-z])mich($|[^a-z])/.test(normalizar(lugar));
        return base + encodeURIComponent(yaDiceMich ? lugar : `${lugar}, Michoacán, México`);
    }

    // ---------- Envío ----------
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        actualizarLimites();
        if (estado) {
            estado.textContent = '';
            estado.classList.remove('show');
        }

        let primerInvalido = null;
        Object.keys(campos).forEach(clave => {
            if (validarCampo(clave) && !primerInvalido) primerInvalido = campos[clave];
        });

        if (primerInvalido) {
            primerInvalido.focus();
            return;
        }

        const nombre = campos.nombre.value.trim().replace(/\s+/g, ' ');
        const telefono = campos.telefono.value.trim();
        const email = campos.email.value.trim();
        const fecha = fechaLegible(campos.fecha.value);
        const lugar = campos.lugar.value.trim();
        const mensaje = campos.mensaje.value.trim();

        const textoMensaje =
            `Hola, quiero contratar su servicio.\n\n` +
            `*Nombre:* ${nombre}\n` +
            `*Teléfono:* ${telefono}\n` +
            (email ? `*Correo:* ${email}\n` : '') +
            `*Fecha del evento:* ${fecha}\n` +
            `*Ubicación:* ${lugar}\n` +
            `*Mapa:* ${enlaceMapa(lugar)}\n` +
            `*Detalles:* ${mensaje}`;

        abrirSelector(textoMensaje, 'Tu solicitud está lista. ¿A quién quieres enviarla?');
    });
});