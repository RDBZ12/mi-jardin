export function combinarRecordatoriosPendientes(remotos, operaciones) {
  const recordatorios = new Map(remotos.map((recordatorio) => [recordatorio.id, recordatorio]));

  for (const operacion of operaciones) {
    if (operacion.tabla !== 'recordatorios' || !operacion.payload) continue;
    if (operacion.accion === 'upsert') {
      recordatorios.set(operacion.payload.id, operacion.payload);
    } else if (operacion.accion === 'delete') {
      recordatorios.delete(operacion.payload.id);
    } else if (operacion.accion === 'rpc_completar_recordatorio') {
      const local = operacion.payload.actualizacion_local;
      if (local?.estado === 'completado') recordatorios.delete(local.id);
      else if (local) recordatorios.set(local.id, local);
    }
  }

  return [...recordatorios.values()]
    .filter((recordatorio) => recordatorio.estado === 'pendiente')
    .sort((a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora));
}

export function conservarFotosLocales(plantasRemotas, plantasCacheadas) {
  const porId = new Map(plantasCacheadas.map((planta) => [planta.id, planta]));

  return plantasRemotas.map((planta) => {
    const local = porId.get(planta.id);
    if (
      local?.foto_ruta
      && local.foto_ruta === planta.foto_ruta
      && local.foto_local_blob instanceof Blob
    ) {
      return { ...planta, foto_local_blob: local.foto_local_blob };
    }
    return planta;
  });
}
