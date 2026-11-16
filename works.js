/* ------------------------------------------------------------------
   AQUÍ VIVE LA INFORMACIÓN DE TUS TRABAJOS

   CÓMO AÑADIR UN TRABAJO NUEVO
   1) En Blender, nombra el objeto (o un Empty que agrupe varios objetos)
      con el prefijo "trabajo_", por ejemplo:  trabajo_silla
      - Sin espacios ni puntos (Blender cambia "silla.001" al exportar).
        Usa guion bajo:  trabajo_silla_02
      - Pon el origen del objeto en su base: al pasar el mouse "crece"
        un poco desde ese punto.
   2) Aquí abajo agrega una entrada con EXACTAMENTE el mismo nombre.
   3) Exporta de nuevo el GLB de esa sección y listo.

   Si un objeto "trabajo_..." no tiene entrada aquí, se mostrará un aviso
   en el panel y en la consola del navegador (F12).
------------------------------------------------------------------- */

export const WORKS = {
  // Estos dos son SOLO ejemplos: bórralos o reemplázalos por los tuyos.
  trabajo_ejemplo1: {
    title: 'Título del primer trabajo',
    year: '2025',
    category: 'Diseño de producto',
    description:
      'observa este perro.',
    tags: ['Blender', 'Prototipado', 'Ergonomía'],
    images: ['works/ejemplo1/foto1.jpg', 'works/ejemplo1/foto2.jpg'], // ejemplo: ['works/ejemplo1/foto1.jpg', 'works/ejemplo1/foto2.jpg']
    link: '', // opcional: enlace al proyecto completo
    linkText: 'Ver proyecto completo',
  },

  trabajo_ejemplo2: {
    title: 'Título del segundo trabajo',
    year: '2024',
    category: 'Mobiliario',
    description: 'Otra descripción de ejemplo.',
    tags: ['Rhino', 'Manufactura'],
    images: [],
    link: '',
  },

   trabajo_cafetera: {
    title: 'Pocket Barista',
    year: '2025',
    category: 'Diseño de Productos',
    description: 'Modelado y renderizado de una máquina de cappuccino que destaca por su facilidad de uso, capacidades y tamaño compacto.',
    tags: ['Modelado 3D', 'Renderizado', 'Diseño de Productos', 'Blender', 'Manufactura'],
    images: ['works/cafetera/foto1.jpg', 'works/cafetera/foto3.jpg', 'works/cafetera/foto2.jpg'],
    link: '',
  },

   trabajo_lampara: {
    title: 'Áurea',
    year: '2025',
    category: 'Diseño de Productos',
    description: 'Modelado y renderizado de una lámpara de mesa/escritorio que destaca por su forma llamativa y hecha para facilitar su manufactura con materiales eco-amigables',
    tags: ['Modelado 3D', 'Renderizado', 'Diseño de Productos', 'Blender', 'Manufactura'],
    images: ['works/lampara/foto1.jpg', 'works/lampara/foto2.jpg'],
    link: '',
  },

  trabajo_tren: {
    title: 'Trensito para almacenamiento de escritorio',
    year: '2025',
    category: 'Diseño de Productos',
    description: 'Modelado y renderizado de una máquina de cappuccino que destaca por su facilidad de uso, capacidades y tamaño compacto.',
    tags: ['Modelado 3D', 'Renderizado', 'Diseño de Productos', 'Blender', 'Manufactura'],
    images: ['works/cafetera/foto1.jpg', 'works/cafetera/foto3.jpg', 'works/cafetera/foto2.jpg'],
    link: '',
  }, 
  
  trabajo_qvo: {
    title: 'Branding e identidad visual para marca',
    year: '2025',
    category: 'Branding',
    description: 'Se diseñó el branding y la identidad visual de la marca "qvo", empresa dedicada al diseño y manufactura de muebles y otras acomodaciones para el hogar destinadas a espacios compactos',
    tags: ['Modelado 3D', 'Diseño gráfico', 'Branding'],
    images: ['works/qvo/foto1.jpg', 'works/qvo/foto2.jpg', 'works/qvo/foto3.jpg', 'works/qvo/foto4.jpg'],
    link: '',
  },
};
