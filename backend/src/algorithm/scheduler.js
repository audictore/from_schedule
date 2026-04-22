const diasSemana = ["lunes","martes","miercoles","jueves","viernes","sabado"]

const esTutoria      = n => n.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes("TUTORIA")
const esInglesNombre = n => n.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes("INGLES")

function salonLabel(salon) {
    if (!salon) return null
    return salon.edificio ? `${salon.edificio} — ${salon.nombre}` : salon.nombre
}

function calcularHuecosInternos(horarioDia) {
    const asig = horarioDia.map((v,i)=>({v,i})).filter(x=>typeof x.v==='string')
    if (asig.length < 2) return 0
    return horarioDia.slice(asig[0].i+1, asig[asig.length-1].i).filter(v=>typeof v==='number').length
}

function calcularHuecosConBloque(horarioDia, horasAColocar) {
    return calcularHuecosInternos(horarioDia.map(v=>(typeof v==='number'&&horasAColocar.includes(v))?"X":v))
}

function franjaCanonica(docente) {
    const conteo = {}
    diasSemana.forEach(dia => {
        const asig = docente[`asignado_${dia}`]
        if (asig.length > 0) {
            const inicio = Math.min(...asig.map(x => x.h))
            conteo[inicio] = (conteo[inicio] || 0) + 1
        }
    })
    const claves = Object.keys(conteo)
    if (claves.length === 0) return null
    return parseInt(claves.reduce((a, b) => conteo[a] >= conteo[b] ? a : b))
}

function parseDisp(s) {
    if (!s || s === "-") return []
    let h = []
    String(s).split(" ").forEach(r => {
        const [i, f] = r.split("-").map(Number)
        for (let j = i; j < f; j++) h.push(j)
    })
    return h
}

function calcularPenaltySlot(grupo, dia, horasAColocar, docente, nombreMateria) {
    const horarioDia  = grupo[`horario_${dia}`]
    const esTutoriaS  = esTutoria(nombreMateria)
    const esInglesS   = esInglesNombre(nombreMateria)
    const sesionesHoy = horarioDia.filter(v=>typeof v==='string'&&v.startsWith(nombreMateria)).length
    const penaltyRep  = (!esInglesS&&!esTutoriaS&&sesionesHoy>=1)?1_000_000:(esTutoriaS&&sesionesHoy>=2)?1_000_000:0
    const huecos      = calcularHuecosConBloque(horarioDia,horasAColocar)*10_000
    const franja      = franjaCanonica(docente)
    const inicioB     = Math.min(...horasAColocar)
    const penaltyH    = franja!==null?Math.abs(inicioB-franja)*1_000:0
    const asigDia     = horarioDia.filter(v=>typeof v==='string')
    let penaltyAdj    = 0
    if (asigDia.length > 0) {
        const idxA = horarioDia.map((v,i)=>typeof v==='string'?i:-1).filter(i=>i>=0)
        const idxB = horarioDia.map((v,i)=>(typeof v==='number'&&horasAColocar.includes(v))?i:-1).filter(i=>i>=0)
        penaltyAdj = Math.max(0,idxB[0]-idxA[idxA.length-1]-1,idxA[0]-idxB[idxB.length-1]-1)*100
    }
    const diasConClase = diasSemana.filter(d=>grupo[`horario_${d}`].some(v=>typeof v==='string')).length
    const penaltyNew   = (asigDia.length===0&&diasConClase>0)?500:0
    const maxB         = Math.max(...horasAColocar)
    const penaltyPos   = (grupo.turno==="vespertino")?(21-maxB)*10:inicioB*10
    return penaltyRep+huecos+penaltyH+penaltyAdj+penaltyNew+penaltyPos
}

function determinarHorasClase(materia, docente) {
    const tipo = parseInt(docente.tipo_docente)
    const h    = materia.horas_materia
    const d    = {}
    const nm   = materia.nombre_materia.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    if (nm.includes("INGLES"))  { for (let i=1;i<=h;i++) d[`h${i}`]=1; return d }
    if (nm.includes("TUTORIA")) { d.h1=1; d.h2=1; return d }
    if (tipo === 1) {
        if(h===7){d.h1=3;d.h2=2;d.h3=2;}
        else if(h===6){d.h1=3;d.h2=3;}
        else if(h===5){d.h1=3;d.h2=2;}
        else if(h===4){d.h1=2;d.h2=2;}
        else if(h===3){d.h1=2;d.h2=1;}
        else if(h===2){d.h1=1;d.h2=1;}
        else if(h===1){d.h1=1;}
    } else {
        if(h===7){d.h1=2;d.h2=2;d.h3=2;d.h4=1;}
        else if(h===6){d.h1=2;d.h2=2;d.h3=2;}
        else if(h===5){d.h1=2;d.h2=2;d.h3=1;}
        else if(h===4){d.h1=2;d.h2=2;}
        else if(h===3){d.h1=2;d.h2=1;}
        else if(h===2){d.h1=2;}
        else if(h===1){d.h1=1;}
    }
    return d
}

function generarHorarios(datos, opts = {}) {
    const TIEMPO_SA     = opts.tiempoSA ?? 9000
    const ERRORES       = []

    // ── Diagnóstico: razón detallada por la que falla una asignación ──
    function diagnosticar(docente, materia, horasRestantes, tam) {
        const grupo   = materia.grupo
        const baseG   = grupo.turno === "matutino" ? [7,8,9,10,11,12,13,14,15,16,17] : [11,12,13,14,15,16,17,18,19,20]
        const nombreM = materia.nombre_materia
        const esT     = esTutoria(nombreM)
        const esI     = esInglesNombre(nombreM)

        // 1) Solapamiento turno
        let overlapTurno = 0, overlapActual = 0
        diasSemana.forEach(dia => {
            const disp = parseDisp(docente.fila[dia])
            const enTurno = disp.filter(h => baseG.includes(h))
            overlapTurno += enTurno.length
            overlapActual += docente[`lista_${dia}`].filter(h => baseG.includes(h)).length
        })
        if (overlapTurno === 0) return `sin disponibilidad en turno ${grupo.turno.toUpperCase()} del grupo`
        if (overlapActual === 0) return `disp del turno ya saturada por otras asignaciones previas (tenía ${overlapTurno}h, quedan 0h)`
        if (overlapActual < horasRestantes) return `solo le quedan ${overlapActual}h libres en turno del grupo, requiere ${horasRestantes}h`

        // 2) Bloque contiguo
        let huboContiguo = false
        diasSemana.forEach(dia => {
            const hG = grupo[`horario_${dia}`]
            const hD = docente[`lista_${dia}`]
            const libres = hG.filter(h => typeof h === 'number' && hD.includes(h))
            for (let i = 0; i <= libres.length - tam; i++) {
                if (libres[i + tam - 1] === libres[i] + tam - 1) huboContiguo = true
            }
        })
        if (!huboContiguo) return `no hay ${tam}h contiguas libres compartidas entre grupo y docente`

        // 3) Sesiones por día saturadas
        let diasSinConflicto = 0
        diasSemana.forEach(dia => {
            const hG = grupo[`horario_${dia}`]
            const ses = hG.filter(v => typeof v === 'string' && v.startsWith(nombreM)).length
            if (esI) diasSinConflicto++
            else if (esT && ses < 2) diasSinConflicto++
            else if (!esT && ses < 1) diasSinConflicto++
        })
        if (diasSinConflicto === 0) return `grupo ya tiene el máximo de sesiones/día de esta materia en todos los días`

        // 4) Tutoría limit (ya capturado antes, respaldo)
        if (esT && ['PTC','ADMINISTRATIVO','COORDINADOR'].includes(docente.tipoOriginal) && docente.tutoriasScheduled >= 1) {
            return `${docente.tipoOriginal} ya tiene 1 grupo tutorado (límite)`
        }

        // 5) Salón
        let salonOk = false
        diasSemana.forEach(dia => {
            const hG = grupo[`horario_${dia}`]
            const hD = docente[`lista_${dia}`]
            const libres = hG.filter(h => typeof h === 'number' && hD.includes(h))
            for (let i = 0; i <= libres.length - tam; i++) {
                const hSel = libres.slice(i, i + tam)
                if (hSel[tam-1] !== hSel[0]+tam-1) continue
                if (buscarSalonParaBloque(materia.tipoSalonRequerido, grupo.cantidadAlumnos, dia, hSel)) salonOk = true
            }
        })
        if (!salonOk) return `no hay salón tipo ${materia.tipoSalonRequerido || 'NORMAL'} disponible en bloques factibles`

        return `conflicto múltiple (sin combinación factible docente+grupo+día+salón)`
    }
    const MAPA_GRUPOS   = new Map()
    const MAPA_DOCENTES = new Map()
    const salones       = datos.salones || []

    const ocupacionSalones = new Map()
    salones.forEach(s => ocupacionSalones.set(s.id, new Map()))

    const ocuparSalon = (salonId, dia, horas) => {
        if (!ocupacionSalones.has(salonId)) ocupacionSalones.set(salonId, new Map())
        const diasMap = ocupacionSalones.get(salonId)
        if (!diasMap.has(dia)) diasMap.set(dia, new Set())
        horas.forEach(h => diasMap.get(dia).add(h))
    }

    const salonDisponible = (salonId, dia, hora) => {
        const diasMap = ocupacionSalones.get(salonId)
        if (!diasMap) return true
        const horasSet = diasMap.get(dia)
        if (!horasSet) return true
        return !horasSet.has(hora)
    }

    const buscarSalonParaBloque = (tipoRequerido, capacidadGrupo, dia, horas) => {
        const prioridades = [
            s => s.tipo === (tipoRequerido || 'NORMAL') && s.capacidad >= capacidadGrupo,
            s => s.tipo === 'NORMAL'                    && s.capacidad >= capacidadGrupo,
            s => s.tipo === (tipoRequerido || 'NORMAL'),
            s => s.capacidad >= capacidadGrupo,
            s => true
        ]
        for (const filtro of prioridades) {
            const candidatos = salones.filter(filtro).filter(s =>
                horas.every(h => salonDisponible(s.id, dia, h))
            )
            if (candidatos.length > 0) return candidatos[0]
        }
        return null
    }

    // Inicializar grupos
    datos.grupos.forEach(g => {
        const grupo = {
            id:              g.id,
            nombre_grupo:    g.nombre,
            turno:           g.turno.toLowerCase(),
            cantidadAlumnos: g.cantidadAlumnos || 35,
            materias:        []
        }
        const base = grupo.turno === "matutino"
            ? [7,8,9,10,11,12,13,14,15,16,17]
            : [11,12,13,14,15,16,17,18,19,20]
        diasSemana.forEach(d => {
            grupo[`horario_${d}`]       = [...base]
            grupo[`horario_salon_${d}`] = Array(base.length).fill(null)
        })
        MAPA_GRUPOS.set(g.id, grupo)
    })

    // Inicializar docentes
    datos.docentes.forEach(d => {
        const docente = {
            id:                d.id,
            nombre_docente:    d.nombre,
            tipo_docente:      parseInt(d.tipo_docente),
            horas_extra_clase: parseInt(d.horas_extra_clase) || 0,
            horas_carga:       0,
            materias_impartidas: [],
            diasActivosGlobal: new Set(),
            fila:              d.disponibilidad || {},
            tipoOriginal:      d.tipoOriginal    || null,
            gradoAcademico:    d.gradoAcademico  || null,
            tutoriasScheduled: 0
        }
        diasSemana.forEach(dia => {
            docente[`lista_${dia}`]    = parseDisp(d.disponibilidad?.[dia])
            docente[`asignado_${dia}`] = []
        })
        MAPA_DOCENTES.set(d.id, docente)
    })

    // Inicializar asignaciones
    const MISMO_HORARIO_IDS = new Set(
        datos.asignaciones.filter(a => a.mismoHorario).map(a => a.materiaId)
    )
    const SYNC_SLOTS = new Map() // materiaId → [{dia, horas}]

    datos.asignaciones.forEach(asig => {
        const grupo   = MAPA_GRUPOS.get(asig.grupoId)
        const docente = MAPA_DOCENTES.get(asig.docenteId)
        if (!grupo || !docente) return
        const materia = {
            nombre_materia:     asig.nombreMateria,
            horas_materia:      parseInt(asig.horasMateria),
            tsu:                (asig.tsu && asig.tsu !== 'NA') ? asig.tsu : null,
            tipoSalonRequerido: asig.tipoSalonRequerido || null,
            mismoHorario:       !!asig.mismoHorario,
            materiaId:          asig.materiaId,
            grupo, docente,
            desglose_horas: {},
            _preReservada:  false
        }
        grupo.materias.push(materia)
        docente.materias_impartidas.push(materia)
        docente.horas_carga += materia.horas_materia
    })

    // ── Lista de prioridad ────────────────────────────────────────────
    const listaOrdenada = Array.from(MAPA_DOCENTES.values()).map(d => {
        const dispTotal = diasSemana.reduce((s,dia) => s + d[`lista_${dia}`].length, 0)
        d.flexibilidad  = dispTotal - d.horas_carga
        d.esPlaca       = d.materias_impartidas.some(m => m.tsu)
        d.margenCero    = d.flexibilidad <= 0
        return d
    }).sort((a,b) => {
        if (a.margenCero !== b.margenCero) return a.margenCero ? -1 : 1
        if (a.esPlaca !== b.esPlaca)       return a.esPlaca ? -1 : 1
        if (a.tipo_docente !== b.tipo_docente) return a.tipo_docente - b.tipo_docente
        return a.flexibilidad - b.flexibilidad
    })

    // ── PRE-RESERVADO ─────────────────────────────────────────────────
    listaOrdenada.filter(d => d.margenCero && d.esPlaca).forEach(docente => {
        docente.materias_impartidas.filter(m => m.tsu).forEach(materia => {
            let horasRestantes = materia.horas_materia
            diasSemana.forEach(dia => {
                if (horasRestantes <= 0) return
                const hG     = materia.grupo[`horario_${dia}`]
                const hGS    = materia.grupo[`horario_salon_${dia}`]
                const hD     = docente[`lista_${dia}`]
                const libres = hG.filter(h => typeof h === 'number' && hD.includes(h))
                libres.forEach(h => {
                    if (horasRestantes <= 0) return
                    const salon = buscarSalonParaBloque(materia.tipoSalonRequerido, materia.grupo.cantidadAlumnos, dia, [h])
                    const idx   = hG.indexOf(h)
                    hG[idx]  = `${materia.nombre_materia} (${docente.nombre_docente})`
                    hGS[idx] = salonLabel(salon)
                    if (salon) ocuparSalon(salon.id, dia, [h])
                    docente[`lista_${dia}`] = docente[`lista_${dia}`].filter(x => x !== h)
                    docente[`asignado_${dia}`].push({ h, txt: `${materia.nombre_materia} [${materia.grupo.nombre_grupo}]`, salon: salonLabel(salon) })
                    docente.diasActivosGlobal.add(dia)
                    horasRestantes--
                })
            })
            if (horasRestantes > 0) {
                const razon = diagnosticar(docente, materia, horasRestantes, 1)
                ERRORES.push(`D: ${docente.nombre_docente} | G: ${materia.grupo.nombre_grupo} | M: ${materia.nombre_materia} | ⇒ ${razon}`)
            }
            materia._preReservada = true
        })
    })

    // ── SEMILLA INICIAL (solución manual como warm start) ─────────────
    if (opts.semillaInicial && Array.isArray(opts.semillaInicial)) {
        const normalizar = s => (s || '').toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim()
        const mapaGrupoPorNombre = new Map([...MAPA_GRUPOS.values()].map(g => [normalizar(g.nombre_grupo), g]))
        const mapaDocPorNombre   = new Map([...MAPA_DOCENTES.values()].map(d => [normalizar(d.nombre_docente), d]))

        let colocadas = 0, rechazadas = 0
        opts.semillaInicial.forEach(s => {
            const grupo   = mapaGrupoPorNombre.get(normalizar(s.grupo))
            const docente = mapaDocPorNombre.get(normalizar(s.docente))
            if (!grupo || !docente) { rechazadas++; return }

            const materia = grupo.materias.find(m =>
                normalizar(m.nombre_materia) === normalizar(s.materia) &&
                m.docente && m.docente.id === docente.id
            )
            if (!materia) { rechazadas++; return }
            if (materia._preReservada) { rechazadas++; return }

            // Verificar que la hora esté libre en el grupo y en la disp del docente
            const hG     = grupo[`horario_${s.dia}`]
            const hGS    = grupo[`horario_salon_${s.dia}`]
            const idx    = hG.indexOf(s.hora)
            if (idx < 0 || typeof hG[idx] !== 'number') { rechazadas++; return }
            if (!docente[`lista_${s.dia}`].includes(s.hora)) { rechazadas++; return }

            const salon = buscarSalonParaBloque(materia.tipoSalonRequerido, grupo.cantidadAlumnos, s.dia, [s.hora])
            hG[idx]  = `${materia.nombre_materia} (${docente.nombre_docente})`
            hGS[idx] = salonLabel(salon)
            if (salon) ocuparSalon(salon.id, s.dia, [s.hora])
            docente[`lista_${s.dia}`] = docente[`lista_${s.dia}`].filter(h => h !== s.hora)
            docente[`asignado_${s.dia}`].push({ h: s.hora, txt: `${materia.nombre_materia} [${grupo.nombre_grupo}]`, salon: salonLabel(salon) })
            docente.diasActivosGlobal.add(s.dia)

            materia._horasColocadas = (materia._horasColocadas || 0) + 1
            if (materia._horasColocadas >= materia.horas_materia) materia._preReservada = true
            colocadas++
        })
        console.log(`[SEMILLA] ${colocadas} horas colocadas · ${rechazadas} rechazadas`)
    }

    // ── GREEDY ────────────────────────────────────────────────────────
    listaOrdenada.forEach(docente => {
        const calcularDificultad = materia => {
            const nm  = materia.nombre_materia.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
            const tmp = {}
            if (nm.includes("INGLES"))       { for (let i=1;i<=materia.horas_materia;i++) tmp[`h${i}`]=1 }
            else if (nm.includes("TUTORIA")) { tmp.h1=1; tmp.h2=1 }
            else if (docente.tipo_docente===1) { tmp.h1=materia.horas_materia>=4?2:Math.ceil(materia.horas_materia/2) }
            else { tmp.h1=2 }
            const tam = Math.max(...Object.values(tmp), 1)
            const horasHermanos = docente.materias_impartidas
                .filter(m => m !== materia && m.nombre_materia === materia.nombre_materia)
                .reduce((s,m) => s + m.horas_materia, 0)
            let slots = 0
            diasSemana.forEach(dia => {
                const libres = materia.grupo[`horario_${dia}`].filter(h => typeof h==='number' && docente[`lista_${dia}`].includes(h))
                for (let i=0; i<=libres.length-tam; i++) {
                    const sel = libres.slice(i, i+tam)
                    if (sel[tam-1] === sel[0]+tam-1) slots++
                }
            })
            return slots - horasHermanos
        }

        docente.materias_impartidas.sort((a,b) => {
            if (!!a.tsu !== !!b.tsu) return a.tsu ? -1 : 1
            if (esTutoria(a.nombre_materia) !== esTutoria(b.nombre_materia))
                return esTutoria(a.nombre_materia) ? 1 : -1
            if (a.nombre_materia === b.nombre_materia)
                return calcularDificultad(a) - calcularDificultad(b)
            return b.horas_materia - a.horas_materia
        })

        docente.materias_impartidas.forEach(materia => {
            if (materia._preReservada) return

            // Regla: PTC / Administrativo / Coordinador → máximo 1 grupo tutorado
            if (esTutoria(materia.nombre_materia) &&
                ['PTC','ADMINISTRATIVO','COORDINADOR'].includes(docente.tipoOriginal)) {
                if (docente.tutoriasScheduled >= 1) {
                    ERRORES.push(`[TUTORÍA] ${docente.nombre_docente} ya tiene 1 grupo tutorado → omitido para ${materia.grupo.nombre_grupo}`)
                    return
                }
                docente.tutoriasScheduled++
            }

            // ── MISMO HORARIO: sync con primer grupo ya colocado ─────────
            if (materia.mismoHorario && SYNC_SLOTS.has(materia.materiaId)) {
                const slotsSinc = SYNC_SLOTS.get(materia.materiaId)
                for (const { dia, horas } of slotsSinc) {
                    const hG  = materia.grupo[`horario_${dia}`]
                    const hGS = materia.grupo[`horario_salon_${dia}`]
                    const hD  = docente[`lista_${dia}`]
                    if (!horas.every(h => hD.includes(h))) {
                        ERRORES.push(`[SYNC] ${docente.nombre_docente} no disp ${dia} ${horas} | M: ${materia.nombre_materia} | G: ${materia.grupo.nombre_grupo}`)
                        continue
                    }
                    const salon = buscarSalonParaBloque(materia.tipoSalonRequerido, materia.grupo.cantidadAlumnos, dia, horas)
                    horas.forEach(h => {
                        const idx = hG.indexOf(h)
                        if (idx < 0) return
                        hGS[idx] = salonLabel(salon)
                        hG[idx]  = `${materia.nombre_materia} (${docente.nombre_docente})`
                    })
                    if (salon) ocuparSalon(salon.id, dia, horas)
                    docente[`lista_${dia}`] = docente[`lista_${dia}`].filter(h => !horas.includes(h))
                    horas.forEach(h => docente[`asignado_${dia}`].push({
                        h, txt: `${materia.nombre_materia} [${materia.grupo.nombre_grupo}]`, salon: salonLabel(salon)
                    }))
                    docente.diasActivosGlobal.add(dia)
                }
                return
            }

            materia.desglose_horas = determinarHorasClase(materia, docente)
            let horasRestantes  = materia.horas_materia
            let bloquesObj      = Object.values(materia.desglose_horas)
            const esIngles      = esInglesNombre(materia.nombre_materia)
            const esInglesPlaca = esIngles && !!materia.tsu

            while (horasRestantes > 0) {
                const maxD = Math.ceil(materia.horas_materia / 2) + 1
                let tam = bloquesObj.length > 0 ? bloquesObj[0] : 1
                if (tam > horasRestantes) tam = horasRestantes
                if (esInglesPlaca) tam = 1

                const opciones = []
                diasSemana.forEach(dia => {
                    const hG = materia.grupo[`horario_${dia}`]
                    const hD = docente[`lista_${dia}`]
                    if (!docente.diasActivosGlobal.has(dia) && docente.diasActivosGlobal.size >= maxD) return
                    const esTutoriaM = esTutoria(materia.nombre_materia)
                    const sesiones   = hG.filter(v => typeof v==='string' && v.startsWith(materia.nombre_materia)).length
                    if (!esIngles && !esTutoriaM && sesiones >= 1) return
                    if (esTutoriaM && sesiones >= 2) return
                    const libres = hG.filter(h => typeof h==='number' && hD.includes(h))
                    for (let i=0; i<=libres.length-tam; i++) {
                        const hSel = libres.slice(i, i+tam)
                        if (hSel[tam-1] === hSel[0]+tam-1) {
                            const salon = buscarSalonParaBloque(materia.tipoSalonRequerido, materia.grupo.cantidadAlumnos, dia, hSel)
                            opciones.push({
                                dia, horas: hSel,
                                penalty: calcularPenaltySlot(materia.grupo, dia, hSel, docente, materia.nombre_materia),
                                tam, salon
                            })
                        }
                    }
                })

                if (opciones.length > 0) {
                    opciones.sort((a,b) => a.penalty - b.penalty)
                    const m   = opciones[0]
                    const hGS = materia.grupo[`horario_salon_${m.dia}`]
                    materia.grupo[`horario_${m.dia}`] = materia.grupo[`horario_${m.dia}`]
                        .map((h,i) => {
                            if (m.horas.includes(h)) {
                                hGS[i] = salonLabel(m.salon)
                                return `${materia.nombre_materia} (${docente.nombre_docente})`
                            }
                            return h
                        })
                    if (m.salon) ocuparSalon(m.salon.id, m.dia, m.horas)
                    docente[`lista_${m.dia}`] = docente[`lista_${m.dia}`].filter(h => !m.horas.includes(h))
                    m.horas.forEach(h => docente[`asignado_${m.dia}`].push({
                        h, txt: `${materia.nombre_materia} [${materia.grupo.nombre_grupo}]`, salon: salonLabel(m.salon)
                    }))
                    docente.diasActivosGlobal.add(m.dia)
                    horasRestantes -= m.tam
                    // Registrar slot del primer grupo para mismoHorario
                    if (materia.mismoHorario) {
                        if (!SYNC_SLOTS.has(materia.materiaId)) SYNC_SLOTS.set(materia.materiaId, [])
                        SYNC_SLOTS.get(materia.materiaId).push({ dia: m.dia, horas: [...m.horas] })
                    }
                    if (!esInglesPlaca && bloquesObj.length > 0) {
                        if (m.tam >= bloquesObj[0]) bloquesObj.shift()
                        else bloquesObj[0] -= m.tam
                    }
                } else {
                    if (!esInglesPlaca && bloquesObj.length > 0 && bloquesObj[0] > 1) {
                        let t = bloquesObj.shift(); bloquesObj.unshift(1, t-1); bloquesObj.sort((a,b) => b-a)
                    } else {
                        const razon = diagnosticar(docente, materia, horasRestantes, Math.max(1, tam))
                        ERRORES.push(`D: ${docente.nombre_docente} | G: ${materia.grupo.nombre_grupo} | M: ${materia.nombre_materia} | ⇒ ${razon}`)
                        horasRestantes = 0
                    }
                }
            }
        })
    })

    // ── Validación: horas mínimas por PA ──────────────────────────────
    // Licenciatura ≥ 23h | Maestría ≥ 21h | Doctorado ≥ 19h
    const MIN_HORAS_PA = { LICENCIATURA: 23, MAESTRIA: 21, DOCTORADO: 19 }
    const ADVERTENCIAS = []
    MAPA_DOCENTES.forEach(docente => {
        if (docente.tipoOriginal !== 'PA') return
        const minimo  = MIN_HORAS_PA[docente.gradoAcademico]
        if (!minimo) return
        const horasReales = diasSemana.reduce((s, dia) => s + docente[`asignado_${dia}`].length, 0)
        if (horasReales < minimo) {
            ADVERTENCIAS.push(
                `[HORAS MÍNIMAS] ${docente.nombre_docente} (${docente.gradoAcademico}) ` +
                `tiene ${horasReales}h programadas — mínimo requerido: ${minimo}h`
            )
        }
    })

    // ── Simulated Annealing ───────────────────────────────────────────
    function costoGlobal() {
        let c = 0
        MAPA_GRUPOS.forEach(g => diasSemana.forEach(dia => { c += calcularHuecosInternos(g[`horario_${dia}`]) * 10000 }))
        MAPA_DOCENTES.forEach(d => {
            const ini = diasSemana.map(dia => d[`asignado_${dia}`]).filter(a => a.length > 0).map(a => Math.min(...a.map(x => x.h)))
            if (ini.length > 1) { const med = ini.reduce((s,v) => s+v, 0)/ini.length; c += ini.reduce((s,v) => s+Math.pow(v-med,2), 0)/ini.length*1000 }
        })
        MAPA_GRUPOS.forEach(g => {
            diasSemana.forEach(dia => {
                const h  = g[`horario_${dia}`]
                const ai = h.map((v,i) => typeof v==='string'?i:-1).filter(i=>i>=0)
                if (!ai.length) return
                const li = ai[0], lf = (h.length-1)-ai[ai.length-1]
                if (g.turno === "matutino") { c += li*500; c += lf*200 } else { c += lf*500; c += li*200 }
            })
        })
        MAPA_GRUPOS.forEach(g => {
            const cx = diasSemana.map(dia => g[`horario_${dia}`].filter(v => typeof v==='string').length).filter(n => n>0)
            if (cx.length > 1) { const med = cx.reduce((s,v) => s+v, 0)/cx.length; c += cx.reduce((s,v) => s+Math.pow(v-med,2), 0)/cx.length*10 }
        })
        return c
    }

    function serializarEstado() {
        const gr = {}, dc = {}
        MAPA_GRUPOS.forEach((g,k) => {
            gr[k] = {}
            diasSemana.forEach(dia => {
                gr[k][dia]        = [...g[`horario_${dia}`]]
                gr[k][`s_${dia}`] = [...g[`horario_salon_${dia}`]]
            })
        })
        MAPA_DOCENTES.forEach((d,k) => {
            dc[k] = {}
            diasSemana.forEach(dia => {
                dc[k][`lista_${dia}`]    = [...d[`lista_${dia}`]]
                dc[k][`asignado_${dia}`] = d[`asignado_${dia}`].map(x => ({...x}))
            })
        })
        const oc = {}
        ocupacionSalones.forEach((diasMap, salonId) => {
            oc[salonId] = {}
            diasMap.forEach((horasSet, dia) => { oc[salonId][dia] = [...horasSet] })
        })
        return { grupos: gr, docentes: dc, ocupacion: oc }
    }

    function restaurarEstado(est) {
        MAPA_GRUPOS.forEach((g,k) => diasSemana.forEach(dia => {
            g[`horario_${dia}`]       = [...est.grupos[k][dia]]
            g[`horario_salon_${dia}`] = [...est.grupos[k][`s_${dia}`]]
        }))
        MAPA_DOCENTES.forEach((d,k) => {
            diasSemana.forEach(dia => {
                d[`lista_${dia}`]    = [...est.docentes[k][`lista_${dia}`]]
                d[`asignado_${dia}`] = est.docentes[k][`asignado_${dia}`].map(x => ({...x}))
            })
            d.diasActivosGlobal = new Set(diasSemana.filter(dia => d[`asignado_${dia}`].length > 0))
        })
        ocupacionSalones.forEach((diasMap, salonId) => {
            diasMap.clear()
            const oc = est.ocupacion[salonId] || {}
            Object.entries(oc).forEach(([dia, horas]) => diasMap.set(dia, new Set(horas)))
        })
    }

    // ── Helpers block-aware ───────────────────────────────────────────
    function getBase(grupo) {
        return grupo.turno === "matutino"
            ? [7,8,9,10,11,12,13,14,15,16,17]
            : [11,12,13,14,15,16,17,18,19,20]
    }

    // Extrae bloques contiguos (misma materia+docente consecutivos) del horario
    function extraerBloques() {
        const bloques = []
        MAPA_GRUPOS.forEach(grupo => {
            const base = getBase(grupo)
            diasSemana.forEach(diaOrigen => {
                const h  = grupo[`horario_${diaOrigen}`]
                const hS = grupo[`horario_salon_${diaOrigen}`]
                let i = 0
                while (i < h.length) {
                    if (typeof h[i] !== 'string') { i++; continue }
                    let j = i + 1
                    while (j < h.length && h[j] === h[i]) j++
                    const m = h[i].match(/^(.+) \((.+)\)$/)
                    if (m) {
                        bloques.push({
                            grupo, diaOrigen,
                            indices:       Array.from({length: j-i}, (_, k) => i+k),
                            horasReales:   Array.from({length: j-i}, (_, k) => base[i+k]),
                            salonesOrigen: Array.from({length: j-i}, (_, k) => hS[i+k]),
                            nombreMateria: m[1].trim(),
                            nombreDocente: m[2].trim(),
                            texto:         h[i]
                        })
                    }
                    i = j
                }
            })
        })
        return bloques
    }

    // Libera un bloque del horario y actualiza docente/salones
    function liberarBloque(b, doc) {
        b.indices.forEach((idx, k) => {
            b.grupo[`horario_${b.diaOrigen}`][idx]       = b.horasReales[k]
            b.grupo[`horario_salon_${b.diaOrigen}`][idx] = null
        })
        b.salonesOrigen.forEach((sl, k) => {
            if (!sl) return
            const nombre = sl.includes(' — ') ? sl.split(' — ')[1] : sl
            const sObj   = salones.find(s => s.nombre === nombre)
            if (sObj) {
                const dm = ocupacionSalones.get(sObj.id)
                dm?.get(b.diaOrigen)?.delete(b.horasReales[k])
            }
        })
        b.horasReales.forEach(h => {
            const li = doc[`asignado_${b.diaOrigen}`]
            const ei = li.findIndex(x => x.h === h)
            if (ei >= 0) li.splice(ei, 1)
            if (!doc[`lista_${b.diaOrigen}`].includes(h)) doc[`lista_${b.diaOrigen}`].push(h)
        })
        doc[`lista_${b.diaOrigen}`].sort((a, c) => a - c)
        if (!doc[`asignado_${b.diaOrigen}`].length) doc.diasActivosGlobal.delete(b.diaOrigen)
    }

    // Coloca un bloque en el horario en un día+horas dados
    function colocarBloque(b, dia, horas, doc) {
        const base  = getBase(b.grupo)
        const salon = buscarSalonParaBloque(null, b.grupo.cantidadAlumnos || 35, dia, horas)
        const sl    = salonLabel(salon)
        horas.forEach(h => {
            const idx = base.indexOf(h)
            if (idx < 0) return
            b.grupo[`horario_${dia}`][idx]       = b.texto
            b.grupo[`horario_salon_${dia}`][idx] = sl
        })
        if (salon) ocuparSalon(salon.id, dia, horas)
        horas.forEach(h => {
            doc[`asignado_${dia}`].push({ h, txt: `${b.nombreMateria} [${b.grupo.nombre_grupo}]`, salon: sl })
            doc[`lista_${dia}`] = doc[`lista_${dia}`].filter(x => x !== h)
        })
        doc.diasActivosGlobal.add(dia)
    }

    // Devuelve ventanas de 'tam' horas consecutivas disponibles en un día para grupo+docente
    function ventanasEnDia(grupo, dia, doc, tam) {
        const base = getBase(grupo)
        const disp = parseDisp(doc.fila[dia])
        const h    = grupo[`horario_${dia}`]
        const ocup = new Set(doc[`asignado_${dia}`].map(x => x.h))
        const result = []
        for (let i = 0; i <= base.length - tam; i++) {
            const sel = base.slice(i, i + tam)
            if (sel[tam-1] !== sel[0] + tam - 1) continue
            if (!sel.every((hora, k) => typeof h[i+k] === 'number')) continue
            if (!sel.every(hora => disp.includes(hora))) continue
            if (sel.some(hora => ocup.has(hora))) continue
            result.push(sel)
        }
        return result
    }

    function generarVecino() {
        const bloques = extraerBloques()
        if (!bloques.length) return false
        const op = Math.random()

        // ── Op 1: Mover bloque a otro día (55%) ──────────────────────────
        if (op < 0.55) {
            for (let t = 0; t < 50; t++) {
                const b   = bloques[Math.floor(Math.random() * bloques.length)]
                const doc = [...MAPA_DOCENTES.values()].find(d => d.nombre_docente === b.nombreDocente)
                if (!doc) continue
                const esT = esTutoria(b.nombreMateria), esI = esInglesNombre(b.nombreMateria)
                const tam = b.horasReales.length
                const dias = diasSemana.filter(d => {
                    if (d === b.diaOrigen) return false
                    const ses = b.grupo[`horario_${d}`].filter(v => typeof v==='string' && v.startsWith(b.nombreMateria)).length
                    if (!esI && !esT && ses >= 1) return false
                    if (esT && ses >= 2) return false
                    return true
                })
                if (!dias.length) continue
                const dDest = dias[Math.floor(Math.random() * dias.length)]
                const vents = ventanasEnDia(b.grupo, dDest, doc, tam)
                if (!vents.length) continue
                const horasDest = vents[Math.floor(Math.random() * vents.length)]
                if (!buscarSalonParaBloque(null, b.grupo.cantidadAlumnos || 35, dDest, horasDest)) continue
                liberarBloque(b, doc)
                colocarBloque(b, dDest, horasDest, doc)
                return true
            }
            return false
        }

        // ── Op 2: Desplazar bloque dentro del mismo día (25%) ────────────
        if (op < 0.80) {
            for (let t = 0; t < 30; t++) {
                const b   = bloques[Math.floor(Math.random() * bloques.length)]
                const doc = [...MAPA_DOCENTES.values()].find(d => d.nombre_docente === b.nombreDocente)
                if (!doc) continue
                const tam   = b.horasReales.length
                const vents = ventanasEnDia(b.grupo, b.diaOrigen, doc, tam)
                if (!vents.length) continue
                const horasDest = vents[Math.floor(Math.random() * vents.length)]
                if (!buscarSalonParaBloque(null, b.grupo.cantidadAlumnos || 35, b.diaOrigen, horasDest)) continue
                liberarBloque(b, doc)
                colocarBloque(b, b.diaOrigen, horasDest, doc)
                return true
            }
            return false
        }

        // ── Op 3: Intercambiar dos bloques del mismo grupo/docente (20%) ──
        for (let t = 0; t < 30; t++) {
            const b1 = bloques[Math.floor(Math.random() * bloques.length)]
            const candidatos = bloques.filter(b =>
                b !== b1 &&
                b.grupo.id === b1.grupo.id &&
                b.diaOrigen !== b1.diaOrigen &&
                b.nombreDocente === b1.nombreDocente &&
                b.horasReales.length === b1.horasReales.length
            )
            if (!candidatos.length) continue
            const b2  = candidatos[Math.floor(Math.random() * candidatos.length)]
            const doc = [...MAPA_DOCENTES.values()].find(d => d.nombre_docente === b1.nombreDocente)
            if (!doc) continue
            // Verificar disponibilidad cruzada del docente
            const d1 = parseDisp(doc.fila[b2.diaOrigen]), d2 = parseDisp(doc.fila[b1.diaOrigen])
            if (!b1.horasReales.every(h => d1.includes(h))) continue
            if (!b2.horasReales.every(h => d2.includes(h))) continue
            // Verificar que el docente no tenga otro evento a esas horas (excluyendo los propios bloques)
            const o1 = new Set(doc[`asignado_${b2.diaOrigen}`].filter(x => !b2.horasReales.includes(x.h)).map(x => x.h))
            const o2 = new Set(doc[`asignado_${b1.diaOrigen}`].filter(x => !b1.horasReales.includes(x.h)).map(x => x.h))
            if (b1.horasReales.some(h => o1.has(h))) continue
            if (b2.horasReales.some(h => o2.has(h))) continue
            // Verificar límites de sesiones en días destino
            const esT1=esTutoria(b1.nombreMateria), esI1=esInglesNombre(b1.nombreMateria)
            const esT2=esTutoria(b2.nombreMateria), esI2=esInglesNombre(b2.nombreMateria)
            const s1d2 = b1.grupo[`horario_${b2.diaOrigen}`].filter(v => typeof v==='string' && v.startsWith(b1.nombreMateria) && v !== b2.texto).length
            const s2d1 = b2.grupo[`horario_${b1.diaOrigen}`].filter(v => typeof v==='string' && v.startsWith(b2.nombreMateria) && v !== b1.texto).length
            if (!esI1 && !esT1 && s1d2 >= 1) continue
            if (esT1 && s1d2 >= 2) continue
            if (!esI2 && !esT2 && s2d1 >= 1) continue
            if (esT2 && s2d1 >= 2) continue
            liberarBloque(b1, doc)
            liberarBloque(b2, doc)
            colocarBloque(b1, b2.diaOrigen, b2.horasReales, doc)
            colocarBloque(b2, b1.diaOrigen, b1.horasReales, doc)
            return true
        }
        return false
    }

    let costoActual = costoGlobal()
    let mejorEstado = serializarEstado()
    let mejorCosto  = costoActual
    let temperatura = 5000
    const T0        = 5000
    const enf       = Math.pow(0.1/5000, 1/50000)
    const t0        = Date.now()
    let iter=0, acept=0, mejor=0, sinMejora=0

    while (Date.now()-t0 < TIEMPO_SA) {
        const antes = serializarEstado()
        const mov   = generarVecino()
        if (!mov) { temperatura *= enf; iter++; sinMejora++; continue }
        const cN    = costoGlobal()
        const delta = cN - costoActual
        if (delta < 0 || Math.random() < Math.exp(-delta/temperatura)) {
            costoActual = cN; acept++
            if (cN < mejorCosto) { mejorCosto = cN; mejorEstado = serializarEstado(); mejor++; sinMejora = 0 }
            else sinMejora++
        } else { restaurarEstado(antes); sinMejora++ }
        // Reheat si está atascado en óptimo local
        if (sinMejora > 8000) { temperatura = Math.min(T0, temperatura * 10); sinMejora = 0 }
        temperatura *= enf; iter++
    }
    restaurarEstado(mejorEstado)

    // ── Construir resultado ───────────────────────────────────────────
    const erroresUnicos = [...new Set(ERRORES)]
    let huecosTotales   = 0
    MAPA_GRUPOS.forEach(g => diasSemana.forEach(dia => { huecosTotales += calcularHuecosInternos(g[`horario_${dia}`]) }))

    const resultadoGrupos   = []
    const resultadoDocentes = []

    MAPA_GRUPOS.forEach(g => {
        const horario = { id: g.id, nombre: g.nombre_grupo, turno: g.turno, dias: {} }
        const base    = g.turno === "matutino" ? [7,8,9,10,11,12,13,14,15,16,17] : [11,12,13,14,15,16,17,18,19,20]
        diasSemana.forEach(dia => {
            horario.dias[dia] = g[`horario_${dia}`].map((v,i) => ({
                hora:    base[i],
                materia: typeof v === 'string' ? v : null,
                salon:   g[`horario_salon_${dia}`][i]
            }))
        })
        resultadoGrupos.push(horario)
    })

    MAPA_DOCENTES.forEach(d => {
        const horario = { id: d.id, nombre: d.nombre_docente, dias: {} }
        diasSemana.forEach(dia => {
            horario.dias[dia] = d[`asignado_${dia}`].sort((a,b) => a.h-b.h)
        })
        resultadoDocentes.push(horario)
    })

    return {
        grupos:       resultadoGrupos,
        docentes:     resultadoDocentes,
        errores:      erroresUnicos,
        advertencias: [...new Set(ADVERTENCIAS)],
        huecos:       huecosTotales,
        iteraciones:  iter,
        mejoras:      mejor,
        costoFinal:   mejorCosto
    }
}

module.exports = { generarHorarios }