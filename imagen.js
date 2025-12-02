function obtenerImagen(eq) {
  // Si el registro tiene imagen, la mostramos
  if (eq.imagen) {
    return `<img src="/${eq.imagen}" width="150" alt="Imagen de ${eq.descripcion}">`;
  }

  // Si no tiene, le asignamos una genérica según categoría
  return `<img src="/imagen/generica/${eq.categoria.toLowerCase()}.jpg" width="150" alt="Genérica">`;
}
