/**
 * data-areas-protegidas.js — Atlas Parte II
 * Datos de las 18 áreas protegidas con concesiones mineras.
 * Fuente: "Contenido Atlas Áreas Protegidas" (FDR, nov 2026).
 *
 * Este archivo es independiente de js/data-territorios.js (Parte I, cerrada).
 * No importar nada de la Parte I para no acoplar las dos ediciones.
 *
 * Campos nuevos respecto a la Parte I:
 *   categoria              — categoría de manejo (kicker de la ficha)
 *   seccion                — agrupación regional del índice
 *   ubicacion              — departamento / región autónoma
 *   stats.porcentaje       — % de la superficie del área concesionada
 *   ficha                  — creación, instrumento legal, reserva de biosfera, RAMSAR
 *   ecosistemas            — ecosistemas en riesgo (chips)
 *   impactos               — impactos señalados (chips)
 *   territorios_relacionados — enlaces a fichas de la Parte I (solo los que el texto de FDR nombra)
 *
 * Países válidos: 'china' | 'colombia' | 'reino-unido' | 'canada' | 'nacional' | 'reserva' | 'sin-nombre'
 *
 * ⚠️ Pendientes de FDR: nombre y empresa de cada concesión (solo Bosawás
 * tiene nombre de lote, tomado del SVG), y qué
 * territorios titulados de la Parte I corresponden a cada área.
 */

const IMPACTOS_BASE = [
  'Cambio de uso de suelo y deforestación',
  'Contaminación del suelo y fuentes hídricas',
  'Pérdida del hábitat de la fauna y la biodiversidad',
];

const SECCIONES = {
  sur: 'Reserva de Biosfera Río San Juan y Caribe Sur',
  bosawas: 'Región de Bosawás',
  norte: 'Caribe Norte',
  macizos: 'Macizos del norte: Matagalpa y Estelí',
  caribe_sur: 'Caribe Sur',
};

const COMUNES = {
  layout: 'B',
  tema: 'verde',
  // Banner de las fichas: la foto de la portada de la Parte II (selva con niebla,
  // enviada por FDR), recortada sin el cielo: 1600×660 y 900×371 para móvil.
  // El banner anterior sigue en img/banners/banner-ap.webp.
  banner: '../../img/banners/banner-ap-portada.webp',
  banner_movil: '../../img/banners/banner-ap-portada-900.webp',
  banner_posicion: '50% 35%',
  // «Ver también en la Parte I» (enlaces de territorios_relacionados): oculto
  // desde el 12 dic hasta decidir si se muestra. Poner true para mostrarlo;
  // los enlaces siguen en los datos de cada área.
  mostrar_relacionados: false,
  // Fondo claro de la columna derecha (quitar esta línea vuelve al verde oscuro)
  fondo_info: '../../img/fondos/fondo-info-claro.webp',
  logo: '../../img/Logo-fdr.webp',
  logo_alt: 'Fundación del Río',
  escala: '—',
  assets: {},
  concesiones: [],
};

function assetsDe(id, archivo) {
  const bp = {
    raster: `../../mapas-raster/${id}/desktop-${archivo}.webp`,
    svg: `../../mapas-svg/${id}/desktop-${archivo}.svg`,
    width: 927,
    height: 980,
  };
  return { desktop: { ...bp }, tablet: { ...bp }, mobile: { ...bp } };
}

const REL_RAMA_KRIOL = { id: '01-rama-kriol', nombre: 'Rama y Kriol' };
const REL_CREOLE = { id: '02-creole-bluefields', nombre: 'Negro Creole de Bluefields' };

const AREAS_PROTEGIDAS = [
  /* ── 01 ── Indio Maíz ─────────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-01-indio-maiz',
    numero: '01',
    nombre: 'Indio Maíz',
    categoria: 'Reserva Biológica',
    seccion: 'sur',
    ubicacion: 'Río San Juan · Región Autónoma de la Costa Caribe Sur',
    pueblos: ['Rama', 'Kriol'],
    assets: assetsDe('ap-01-indio-maiz', 'ap-01-Indio-Maiz'),
    stats: { hectareas_area: '263,980', concesiones: 2, hectareas_concesiones: '55,916.99', porcentaje: '21.18' },
    ficha: { creacion: '1990', instrumento: 'Límites actualizados por Decreto 66-99 (1999)', biosfera: 'Río San Juan · zona núcleo', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de bajura', 'Humedales continentales'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Biológica Indio Maíz se ubica en el sureste de Nicaragua, entre el departamento de Río San Juan y la Región Autónoma de la Costa Caribe Sur. Fue declarada área protegida en 1990, pero en 1999 se actualizaron los límites mediante el Decreto Ejecutivo 66-99, sobre la Actualización y Precisión de Categorías y Límites de las Áreas Protegidas en el Territorio del Sureste de Nicaragua. Posee la categoría de manejo de mayor restricción a la actividad humana y solamente se permite la presencia de las comunidades indígenas y afrodescendientes Rama y Kriol. La Reserva Biológica Indio Maíz forma parte de la zona núcleo de la Reserva de la Biosfera de Río San Juan.',
    concesion_minera: 'Dentro de esta área protegida se otorgaron <strong>2 lotes de concesión minera</strong> a una empresa china, que en conjunto abarcan el 21.18% de su superficie. La actividad minera pone en riesgo los principales ecosistemas de bosque tropical húmedo de bajura y los humedales continentales. <strong>Sus principales impactos incluyen la deforestación y transformación del uso del suelo,</strong> la contaminación de los suelos y las fuentes hídricas, y la destrucción de hábitats naturales, que amenaza la fauna y la biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'El Castillo', svg_id: 'el-castillo', empresa: '—', pais: 'china', hectareas: '—' },
      { nombre: 'La Guinea', svg_id: 'la-guinea', empresa: '—', pais: 'china', hectareas: '—' },
    ],
    territorios_relacionados: [REL_RAMA_KRIOL],
  },

  /* ── 02 ── Cerro Silva ────────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-02-cerro-silva',
    numero: '02',
    nombre: 'Cerro Silva',
    categoria: 'Reserva Natural',
    seccion: 'sur',
    ubicacion: 'Región Autónoma de la Costa Caribe Sur',
    pueblos: ['Rama', 'Kriol'],
    assets: assetsDe('ap-02-cerro-silva', 'ap-02-Cerro-Silva'),
    stats: { hectareas_area: '339,400', concesiones: 1, hectareas_concesiones: '33,863.37', porcentaje: '9.98' },
    ficha: { creacion: '1992', instrumento: 'Límites actualizados por Decreto 66-99 (1999)', biosfera: 'Río San Juan · zona núcleo', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de altura', 'Humedales', 'Sistemas costeros'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Cerro Silva se ubica en el sureste de Nicaragua, en la Región Autónoma de la Costa Caribe Sur. Se reconoció como área protegida en 1992, pero en 1999 se actualizaron los límites mediante el Decreto Ejecutivo 66-99, sobre la Actualización y Precisión de Categorías y Límites de las Áreas Protegidas en el Territorio del Sureste de Nicaragua. La Reserva Natural Cerro Silva forma parte de la zona núcleo de la Reserva de la Biosfera de Río San Juan y dentro de ella viven las comunidades indígenas y afrodescendientes Rama y Kriol.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa minera de origen chino, que cubre el 9.98% de su superficie. La actividad minera en esta área protegida pone en riesgo ecosistemas como los bosques tropicales húmedos de altura, los humedales y los sistemas costeros. <strong>Se espera que los impactos incluyan cambios de uso del suelo, deforestación</strong>, contaminación de los suelos y las fuentes hídricas, así como la pérdida de hábitats para la fauna y de biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Victoria', svg_id: 'victoria', empresa: '—', pais: 'china', hectareas: '33,863.37 dentro del área' },
    ],
    territorios_relacionados: [REL_RAMA_KRIOL],
  },

  /* ── 03 ── Sistema de Humedales de la Bahía de Bluefields ─────────────── */
  {
    ...COMUNES,
    id: 'ap-03-humedales-bluefields',
    numero: '03',
    nombre: 'Sistema de Humedales de la Bahía de Bluefields',
    categoria: 'Humedal',
    seccion: 'sur',
    ubicacion: 'Región Autónoma de la Costa Caribe Sur',
    pueblos: ['Rama', 'Kriol', 'Creole'],
    assets: assetsDe('ap-03-humedales-bluefields', 'ap-03-Humedales-Bluefields'),
    stats: { hectareas_area: '86,500.58', concesiones: 1, hectareas_concesiones: '8,582.71', porcentaje: '9.92' },
    ficha: { creacion: null, instrumento: null, biosfera: null, ramsar: 'Sitio RAMSAR desde 2001' },
    ecosistemas: ['Bosques pantanosos', 'Sistemas marino-costeros (manglares)'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local'],
    descripcion: 'El Sistema de Humedales de la Bahía de Bluefields se ubica en el suroeste de Nicaragua en la Región Autónoma de la Costa Caribe Sur, además comprende parcialmente parte de la Reserva Natural Cerro Silva. El área protegida fue declarada como sitio RAMSAR en 2001. En esta área habitan comunidades indígenas y afrodescendientes Rama, Kriol y Creoles.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa británica que cubre el 9.92% de su superficie. La actividad minera en el Sistema de Humedales de la Bahía de Bluefields pone en riesgo sus principales ecosistemas: los bosques pantanosos y los sistemas marino-costeros (manglares). <strong>Entre las posibles consecuencias de la actividad minera están el cambio de uso del suelo y la deforestación</strong>, la contaminación de los suelos y las fuentes hídricas, la pérdida de hábitats para la fauna y de la biodiversidad, así como las afectaciones al turismo local.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Victoria', svg_id: 'victoria', empresa: '—', pais: 'china', hectareas: '8,582.71 dentro del área' },
    ],
    territorios_relacionados: [REL_RAMA_KRIOL, REL_CREOLE],
  },

  /* ── 04 ── Río San Juan ───────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-04-rio-san-juan',
    numero: '04',
    nombre: 'Río San Juan',
    categoria: 'Refugio de Vida Silvestre',
    seccion: 'sur',
    ubicacion: 'Río San Juan',
    pueblos: ['Rama', 'Kriol'],
    assets: assetsDe('ap-04-rio-san-juan', 'ap-04-Rio-San-Juan'),
    stats: { hectareas_area: '43,518.30', concesiones: 1, hectareas_concesiones: '4,820.59', porcentaje: '11.08' },
    ficha: { creacion: '1990', instrumento: 'Límites actualizados por Decreto 66-99 (1999)', biosfera: 'Río San Juan · zona de amortiguamiento', ramsar: 'Sitio RAMSAR desde 2001' },
    ecosistemas: ['Bosques de galería', 'Sistemas marino-costeros (manglares y yolillales)'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'El Refugio de Vida Silvestre Río San Juan fue declarado área protegida en 1990. Se ubica en el sureste de Nicaragua, en el departamento de Río San Juan. En 1999 se actualizaron los límites mediante el Decreto Ejecutivo 66-99, sobre sobre la Actualización y Precisión de Categorías y Límites de las Áreas Protegidas en el Territorio del Sureste de Nicaragua. El área protegida forma parte de la zona de amortiguamiento de la Reserva de la Biosfera de Río San Juan. Dentro de ella habitan comunidades indígenas y afrodescendientes Rama y Kriol. En 2001 fue declarado como sitio RAMSAR y reconocido como un humedal de importancia internacional.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa minera china, que cubre el 11.08% de su superficie. La actividad minera en esta área protegida pone en riesgo sus principales ecosistemas de bosques de galería y sistemas marino-costeros (manglares y yolillales). <strong>Sus principales impactos son el cambio de uso de suelo y deforestación</strong>, pérdida del hábitat de la fauna y la biodiversidad, afectaciones al turismo local e internacional y la contaminación del suelo y las fuentes hídricas.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'La Guinea', svg_id: 'la-guinea', empresa: '—', pais: 'china', hectareas: '4,820.59 dentro del área' },
    ],
    territorios_relacionados: [REL_RAMA_KRIOL],
  },

  /* ── 05 ── Bosawás ─ primer mapa con assets ───────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-05-bosawas',
    numero: '05',
    nombre: 'Bosawás',
    categoria: 'Reserva Natural',
    seccion: 'bosawas',
    ubicacion: 'Jinotega · Región Autónoma de la Costa Caribe Norte',
    pueblos: ['Mayangna', 'Miskitu'],
    assets: assetsDe('ap-05-bosawas', 'ap-05-Bosawas'),
    stats: { hectareas_area: '680,618', concesiones: 1, hectareas_concesiones: '5,296.58', porcentaje: '0.78' },
    ficha: { creacion: '1991', instrumento: 'Límites actualizados por Ley 407 (2001)', biosfera: 'Bosawás · zona núcleo (desde 1997)', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de altura y bajura', 'Bosques de nebliselva'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Bosawas se ubica en el noroeste de Nicaragua, entre los departamentos de Jinotega y la Región Autónoma de la Costa Caribe Norte. Fue declarada área protegida en 1991, pero en 2001 se actualizaron los límites mediante la Ley 407, Ley que Declara y Define la Reserva de Bosawas. Desde 1997, esta área protegida forma parte de la zona núcleo de la Reserva de la Biosfera de Bosawas. Dentro de ella viven pueblos indígenas Mayangnas y Miskitu de seis territorios titulados.',
    concesion_minera: 'Dentro de esta área protegida se otorgó <strong>1 concesión minera a 1 empresa china</strong>, que cubre el 0.78% de su superficie. La actividad minera en esta área protegida pone en riesgos sus principales ecosistemas de bosque tropical húmedo de altura y bajura y bosques de nebliselva. <strong>Los riesgos de impactos incluyen el cambio de uso de suelo y deforestación</strong>, contaminación del suelo y fuentes hídricas, pérdida del hábitat de la fauna y la biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Nombre tomado del SVG. ⚠️ FDR: empresa y hectáreas del lote completo.
      { nombre: 'La Diabla – Cerro Kum', svg_id: 'la-diabla-cerro-kum', empresa: '—', pais: 'china', hectareas: '5,296.58 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 06 ── Cerro Bana Cruz ────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-06-bana-cruz',
    numero: '06',
    nombre: 'Cerro Bana Cruz',
    categoria: 'Reserva Natural',
    seccion: 'bosawas',
    ubicacion: 'Región Autónoma de la Costa Caribe Norte',
    pueblos: ['Mayangna'],
    assets: assetsDe('ap-06-bana-cruz', 'ap-06-Bana-Cruz'),
    stats: { hectareas_area: '27,047.70', concesiones: 1, hectareas_concesiones: '15,758.56', porcentaje: '58.26' },
    ficha: { creacion: '1991', instrumento: 'Límites actualizados por Ley 407 (2001)', biosfera: 'Bosawás · zona núcleo (desde 1997)', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de bajura y altura'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Cerro Bana Cruz se ubica en el noroeste de Nicaragua, en la Región Autónoma de la Costa Caribe Norte. Se declaró área protegida en 1991. Sin embargo, en el 2001 se actualizaron los límites mediante la Ley 407, Ley que Declara y Define la Reserva de Bosawas. Esta área protegida desde 1997 forma parte de la zona núcleo de la Reserva de la Biosfera de Bosawas y dentro de ella viven comunidades indígenas Mayangnas de dos territorios titulados.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a una empresa china. Este abarca el 58.26% de la superficie de la Reserva Natural Cerro Bana Cruz. La actividad minera en esta área pone en riesgo los ecosistemas de bosque tropical húmedo de bajura y de altura. <strong>Entre sus posibles impactos están el cambio de uso del suelo, la deforestación</strong>, la contaminación de los suelos y las fuentes hídricas, así como la pérdida de hábitats para la fauna y de la biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'El Salto', svg_id: 'el-salto', empresa: '—', pais: 'china', hectareas: '15,758.56 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 07 ── Cerro Cola Blanca ──────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-07-cola-blanca',
    numero: '07',
    nombre: 'Cerro Cola Blanca',
    categoria: 'Reserva Natural',
    seccion: 'bosawas',
    ubicacion: 'Región Autónoma de la Costa Caribe Norte',
    pueblos: ['Mayangna'],
    assets: assetsDe('ap-07-cola-blanca', 'ap-07-Cola-Blanca'),
    stats: { hectareas_area: '10,540', concesiones: 1, hectareas_concesiones: '5,485.14', porcentaje: '52.04' },
    ficha: { creacion: '1991', instrumento: 'Límites actualizados por Ley 407 (2001)', biosfera: 'Bosawás · zona núcleo (desde 1997)', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de bajura'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Cerro Cola Blanca se ubica en el noroeste de Nicaragua, en la Región Autónoma de la Costa Caribe Norte. Esta fue declarada área protegida en 1991, pero en el año 2001 se actualizaron los límites mediante la Ley 407, Ley que Declara y Define la Reserva de Bosawas. El área protegida desde 1997 forma parte de la zona núcleo de la Reserva de la Biosfera de Bosawas. Dentro de ella viven comunidades indígenas Mayangnas de dos territorios titulados.',
    concesion_minera: 'Dentro de la Reserva Natural Cerro Cola Blanca se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa minera china y cubre el 52.04% de su superficie. La actividad minera en la Reserva Natural Cerro Cola Blanca pone en riesgo su principal ecosistema de bosque tropical húmedo de bajura. <strong>Entre los riesgos ambientales están el cambio de uso del suelo y la deforestación</strong>, la contaminación de los suelos y las fuentes hídricas, así como la pérdida de hábitats para la fauna y de la biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Nombre tomado de la leyenda del mapa de QGIS. ⚠️ FDR: empresa.
      { nombre: 'Kukalaya', svg_id: 'kukalaya', empresa: '—', pais: 'china', hectareas: '5,485.14 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 08 ── Pis Pis ────────────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-08-pis-pis',
    numero: '08',
    nombre: 'Pis Pis',
    categoria: 'Reserva Natural',
    seccion: 'bosawas',
    ubicacion: 'Región Autónoma de la Costa Caribe Norte',
    pueblos: ['Mayangna'],
    assets: assetsDe('ap-08-pis-pis', 'ap-08-Pis-Pis'),
    stats: { hectareas_area: '4,385.80', concesiones: 1, hectareas_concesiones: '523.46', porcentaje: '11.94' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: 'Dentro de Bosawás, no reconocida en la Ley 407', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de altura y bajura'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Pis Pis se ubica en el noroeste de Nicaragua, en la Región Autónoma de la Costa Caribe Norte. En 1991 fue declarada área protegida mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Pese a que el área se ubica dentro de los límites de la Reserva de la Biosfera de Bosawas no se reconoció como parte de ella en la Ley 407, Ley que Declara y Define la Reserva de Bosawas de 2001. Dentro de ella viven indígenas Mayangnas de un territorio titulado.',
    concesion_minera: 'Dentro de la Reserva Natural Pis Pis se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa minera colombiana que cubre el 11.94% de su superficie. La actividad minera en esta área protegida pone en riesgo sus principales ecosistemas de bosque tropical húmedo de altura y bajura. <strong>Entre los riesgos ambientales asociados a la actividad minera están el cambio de uso del suelo y la deforestación</strong>, la contaminación de los suelos y las fuentes hídricas, así como la pérdida de hábitats para la fauna y de la biodiversidad.',
    paises: ['colombia'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'BONANZA H-I', svg_id: 'bonanza-h-i', empresa: '—', pais: 'colombia', hectareas: '523.46 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 09 ── Cerro Saslaya ──────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-09-saslaya',
    numero: '09',
    nombre: 'Cerro Saslaya',
    categoria: 'Reserva Natural',
    seccion: 'bosawas',
    ubicacion: 'Jinotega · Región Autónoma de la Costa Caribe Norte',
    pueblos: ['Mayangna'],
    stats: { hectareas_area: '63,286.80', concesiones: 1, hectareas_concesiones: '0.98', porcentaje: '0.002' },
    ficha: { creacion: '1991', instrumento: 'Límites actualizados por Ley 407 (2001)', biosfera: 'Bosawás · zona núcleo (desde 1997)', ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de altura', 'Bosques nubosos'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Cerro Saslaya se ubica en el noroeste de Nicaragua, entre el departamento de Jinotega y la Región Autónoma de la Costa Caribe Norte. En 1991 fue declarada área protegida, pero en el año 2001 se actualizaron los límites mediante la Ley 407. Desde 1997, esta área protegida forma parte de la zona núcleo de la Reserva de Biosfera de Bosawas. Dentro de ella se encuentra un territorio Mayangna titulado.',
    concesion_minera: 'Dentro del área protegida se ha otorgado <strong>1 lote de concesiones mineras</strong> a 1 empresa minera de capital chino. Esta cubre el 0.002% de su superficie. La actividad minera en la Reserva Natural Cerro Saslaya pone en riesgos <strong>sus principales ecosistemas de bosques tropicales húmedos de altura y bosques nubosos.</strong> Se espera que los impactos incluyan el cambio de uso del suelo y la deforestación, la contaminación de los suelos y las fuentes hídricas, y la pérdida de hábitats para la fauna y de la biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'El Hormiguero', svg_id: 'el-hormiguero', empresa: '—', pais: 'china', hectareas: '0.98 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 10 ── Yulu ───────────────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-10-yulu',
    numero: '10',
    nombre: 'Yulu',
    categoria: 'Reserva Natural',
    seccion: 'norte',
    ubicacion: 'Región Autónoma de la Costa Caribe Norte',
    pueblos: ['Miskitu'],
    assets: assetsDe('ap-10-yulu', 'ap-10-Yulu'),
    stats: { hectareas_area: '4,413.20', concesiones: 1, hectareas_concesiones: '2,940.76', porcentaje: '66.64' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosques de pinos'],
    impactos: IMPACTOS_BASE,
    descripcion: 'La Reserva Natural Yulu se ubica en el noroeste de Nicaragua, en la Región Autónoma de la Costa Caribe Norte. Fue declarada área protegida en el año 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. En esta área habitan indígenas Miskitu de un territorio titulado.',
    concesion_minera: 'Dentro de la Reserva Natural Yulu se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa de origen chino y abarca el 66.64% de su superficie. La actividad minera en esta área protegida pone en riesgo sus principales ecosistemas de bosque de pinos. <strong>La actividad minera puede provocar cambios en el uso del suelo y deforestación</strong>, contaminar los suelos y las fuentes hídricas, y ocasionar la pérdida de hábitats para la fauna y de la biodiversidad.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Yulu Awaskira', svg_id: 'yulu-awaskira', empresa: '—', pais: 'china', hectareas: '2,940.76 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 11 ── Yucul ──────────────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-11-yucul',
    numero: '11',
    nombre: 'Yucul',
    categoria: 'Reserva de Recursos Genéticos',
    seccion: 'macizos',
    ubicacion: 'Matagalpa',
    pueblos: [],
    assets: assetsDe('ap-11-yucul', 'ap-11-Yucul'),
    stats: { hectareas_area: '5,584.50', concesiones: 2, hectareas_concesiones: '5,584.50', porcentaje: '100' },
    ficha: { creacion: '1990', instrumento: 'Decreto 526', biosfera: null, ramsar: null },
    ecosistemas: ['Bosques de pinos y robles', 'Bosques de nebliselva'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'La Reserva de Recursos Genéticos Cerro Yucul se ubica en el norte de Nicaragua, en el departamento de Matagalpa. Se declaró área protegida en el 1990 mediante el Decreto Ejecutivo 526, sobre la Creación de Reserva Genética Forestal. La reserva forma parte de las zonas montañosas de la ciudad de Matagalpa, donde destacan la producción de café, el turismo rural y los recursos hídricos. Es la única reserva genética del país y tiene especial importancia para la conservación de dos especies de pino: <em>Pinus oocarpa</em> y <em>Pinus tecunumanii</em>.',
    concesion_minera: 'Dentro del área protegida se otorgaron <strong>2 lotes de concesión minera</strong> a una empresa china, que en conjunto abarcan el <strong>100% de su superficie</strong>. La actividad minera en la Reserva de Recursos Genéticos Cerro Yucul pone en riesgo a sus principales ecosistemas de bosque de pinos y robles y bosques de nebliselva. <strong>Entre los principales impactos están el cambio de uso del suelo y la deforestación</strong>, la pérdida de hábitats para la fauna y de la biodiversidad, la contaminación de los suelos y las fuentes hídricas, así como la disminución del turismo local e internacional.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'La Perla', svg_id: 'la-perla', empresa: '—', pais: 'china', hectareas: '—' },
      { nombre: 'Santa Emilia', svg_id: 'santa-emilia', empresa: '—', pais: 'china', hectareas: '—' },
    ],
    territorios_relacionados: [],
  },

  /* ── 12 ── Cerro Guabule ──────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-12-guabule',
    numero: '12',
    nombre: 'Cerro Guabule',
    categoria: 'Reserva Natural',
    seccion: 'macizos',
    ubicacion: 'Matagalpa',
    pueblos: [],
    assets: assetsDe('ap-12-guabule', 'ap-12-Guabule'),
    stats: { hectareas_area: '6,408.80', concesiones: 1, hectareas_concesiones: '4,558.96', porcentaje: '71.14' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosques de pinos', 'Bosques de nebliselva'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'La Reserva Natural Cerro Guabule se ubica en el norte de Nicaragua, en el departamento de Matagalpa y fue declarada área protegida en el año 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos. Dicha reserva forma parte de las zonas montañosas de Matagalpa, caracterizadas por la producción de café, el turismo rural y la disponibilidad de recursos hídricos.',
    concesion_minera: 'Dentro del área protegida se ha otorgado <strong>1 lote de concesión minera</strong> a una empresa china, que abarca el 71.14% de su superficie. La actividad minera pone en riesgo ecosistemas como los bosques de pino y los bosques de nebliselva. <strong>Los riesgos de impacto incluyen la contaminación de los suelos y las fuentes hídricas</strong>, la pérdida de hábitats para la fauna y de la biodiversidad, el cambio de uso del suelo y la deforestación, así como la disminución del turismo local e internacional.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'La Perla', svg_id: 'la-perla', empresa: '—', pais: 'china', hectareas: '4,558.96 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 13 ── Fila Cerro Frío – La Cumplida ──────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-13-cerro-frio-la-cumplida',
    numero: '13',
    nombre: 'Fila Cerro Frío–La Cumplida',
    categoria: 'Reserva Natural',
    seccion: 'macizos',
    ubicacion: 'Matagalpa',
    pueblos: [],
    assets: assetsDe('ap-13-cerro-frio-la-cumplida', 'ap-13-Cerro-Frio-La-Cumplida'),
    stats: { hectareas_area: '5,146.90', concesiones: 1, hectareas_concesiones: '2,679.02', porcentaje: '52.05' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de altura', 'Bosques de nebliselva'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'La Reserva Natural Fila Cerro Frío-La Cumplida se ubica en el norte de Nicaragua, en el departamento de Matagalpa. Fue declarado área protegida en el año 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Dicha reserva forma parte de las zonas montañosas de Matagalpa con alta producción de café, turismo rural y recursos hídricos.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a una empresa china, que abarca el 52.05% de su superficie. La actividad minera en la Reserva Natural Fila Cerro Frío-La Cumplida pone en riesgo ecosistemas como los bosques tropicales húmedos de altura y los bosques de nebliselva. <strong>Entre sus posibles impactos están el cambio de uso del suelo y la deforestación, la contaminación de los suelos</strong> y las fuentes hídricas, la pérdida de hábitats para la fauna y de la biodiversidad, así como la disminución del turismo local e internacional.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Santa Emilia', svg_id: 'santa-emilia', empresa: '—', pais: 'china', hectareas: '2,679.02 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 14 ── Cerro Apante ───────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-14-apante',
    numero: '14',
    nombre: 'Cerro Apante',
    categoria: 'Reserva Natural',
    seccion: 'macizos',
    ubicacion: 'Matagalpa',
    pueblos: [],
    assets: assetsDe('ap-14-apante', 'ap-14-Apante'),
    stats: { hectareas_area: '1,962.30', concesiones: 1, hectareas_concesiones: '1,858.87', porcentaje: '94.73' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosque tropical húmedo de altura', 'Bosques de nebliselva'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'La Reserva Natural Cerro Apante se ubica en el norte de Nicaragua, en el departamento de Matagalpa y fue declarada área protegida en el año 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Al estar ubicada en el entorno montañoso de Matagalpa, la reserva se caracteriza por la producción de café, el desarrollo del turismo rural y la presencia de recursos hídricos.',
    concesion_minera: 'La Reserva Natural Cerro Apante alberga bosques tropicales húmedos de altura y bosques de nebliselva, ecosistemas que están expuestos a los riesgos de la actividad minera. <strong>Entre los posibles impactos de esta actividad están el cambio de uso del suelo y la deforestación, la contaminación de los suelos</strong> y las fuentes hídricas, la pérdida de hábitats para la fauna y de la biodiversidad, así como la disminución del turismo local e internacional. Dentro del área protegida se ha otorgado <strong>1 lote de concesión minera</strong> a una empresa china, que abarca el 94.73% de su superficie.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Santa Emilia', svg_id: 'santa-emilia', empresa: '—', pais: 'china', hectareas: '1,858.87 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 15 ── Salto Río Yasika ───────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-15-yasika',
    numero: '15',
    nombre: 'Salto Río Yasica',
    categoria: 'Reserva Natural',
    seccion: 'macizos',
    ubicacion: 'Matagalpa',
    pueblos: [],
    assets: assetsDe('ap-15-yasika', 'ap-15-Yasica'),
    stats: { hectareas_area: '410.70', concesiones: 1, hectareas_concesiones: '410.70', porcentaje: '100' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosque riberino', 'Río Yasika'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'La Reserva Natural Salto Río Yasica está ubicada en el norte de Nicaragua, en el departamento de Matagalpa. Se declaró área protegida en 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Dicha reserva forma parte de las zonas montañosas de Matagalpa con alta producción de café, turismo rural y recursos hídricos.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa minera china, y <strong>cubre el 100% de su superficie</strong>. La actividad minera en la Reserva Natural Salto Río Yasica pone en riesgo sus principales ecosistemas de bosques de ribera y el Río Yasica. <strong>Sus principales impactos serían el cambio de uso de suelo y deforestación, contaminación del suelo</strong> y fuentes hídricas, pérdida del hábitat de la fauna y la biodiversidad, y el turismo local e internacional.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Santa Emilia', svg_id: 'santa-emilia', empresa: '—', pais: 'china', hectareas: '410.70 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 16 ── Cerro Arenal ───────────────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-16-arenal',
    numero: '16',
    nombre: 'Cerro El Arenal',
    categoria: 'Reserva Natural',
    seccion: 'macizos',
    ubicacion: 'Matagalpa',
    pueblos: [],
    assets: assetsDe('ap-16-arenal', 'ap-16-Arenal'),
    stats: { hectareas_area: '1,415.20', concesiones: 1, hectareas_concesiones: '242.08', porcentaje: '17.11' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosques nubosos', 'Sistemas agroforestales'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local e internacional'],
    descripcion: 'La Reserva Natural Cerro El Arenal está ubicada en el departamento de Matagalpa, al norte de Nicaragua. Se declaró área protegida en 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Su entorno montañoso se caracteriza por la producción de café, el turismo rural y la presencia de importantes recursos hídricos.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa minera china que cubre 17.11% de su superficie. La concesión minera afecta las fincas Las Brisas, San Luis, San Antonio y Verona, ubicadas en las cercanías de la finca Selva Negra, un sitio de referencia turística nacional e internacional. <strong>La actividad minera pone en riesgo ecosistemas como los bosques nubosos y los sistemas agroforestales</strong>. Entre sus posibles impactos están el cambio de uso del suelo y la deforestación, la contaminación de los suelos y las fuentes hídricas, la pérdida de hábitats para la fauna y de la biodiversidad, así como las afectaciones al turismo local e internacional.',
    paises: ['china'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Santa Emilia', svg_id: 'santa-emilia', empresa: '—', pais: 'china', hectareas: '242.08 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 17 ── Cerro Quiabuc – Las Brisas ─────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-17-quiabuc-las-brisas',
    numero: '17',
    nombre: 'Cerro Quiabuc–Las Brisas',
    categoria: 'Reserva Natural',
    seccion: 'macizos',
    ubicacion: 'Estelí',
    pueblos: [],
    assets: assetsDe('ap-17-quiabuc-las-brisas', 'ap-17-Quiabuc-Las-Brisas'),
    stats: { hectareas_area: '14,627.50', concesiones: 1, hectareas_concesiones: '5,906.42', porcentaje: '40.38' },
    ficha: { creacion: '1991', instrumento: 'Decreto 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosques de pino y robles', 'Bosques nubosos'],
    impactos: [...IMPACTOS_BASE, 'Afectaciones al turismo local'],
    descripcion: 'La Reserva Natural Cerro Quiabuc-Las Brisas se ubica en el norte de Nicaragua, en el departamento de Estelí. Se declaró área protegida en el año 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Esta área protegida alberga los picos gemelos más altos del departamento, el Cerro La Fila y el Cerro Las Brisas ambos con 1,603.8 msnm.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa británica que cubre el 40.38% de su superficie. La actividad minera en la Reserva Natural Cerro Quiabuc-Las Brisas pone en riesgo sus principales ecosistemas de bosques de pino y robles, y bosques nubosos. <strong>Sus principales impactos serían el cambio de uso de suelo</strong> y deforestación, contaminación del suelo y fuentes hídricas, pérdida del hábitat de la fauna y la biodiversidad, y el turismo local.',
    paises: ['canada'],
    concesiones: [
      // Lotes según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'Achuapa', svg_id: 'achuapa', empresa: '—', pais: 'canada', hectareas: '5,906.42 dentro del área' },
    ],
    territorios_relacionados: [],
  },

  /* ── 18 ── Serranías de Yolaina ──────────────────────────────────────── */
  {
    ...COMUNES,
    id: 'ap-18-yolaina',
    numero: '18',
    nombre: 'Serranías de Yolaina',
    categoria: 'Reserva Natural',
    seccion: 'caribe_sur',
    // ⚠️ FDR: el documento dice «Región de la Costa Caribe Sur» (sin «Autónoma»).
    ubicacion: 'Región Autónoma de la Costa Caribe Sur',
    pueblos: [],
    assets: assetsDe('ap-18-yolaina', 'ap-18-Yolaina'),
    // ⚠️ FDR: el texto dice 26.27 %, pero 4,533.8 / 17,347.1 = 26.14 %. Se deja la cifra del documento.
    stats: { hectareas_area: '17,347.1', concesiones: 1, hectareas_concesiones: '4,533.8', porcentaje: '26.27' },
    ficha: { creacion: '1991', instrumento: 'Decreto Ejecutivo 42-91', biosfera: null, ramsar: null },
    ecosistemas: ['Bosque húmedo tropical', 'Nebliselva'],
    impactos: [...IMPACTOS_BASE, 'Turismo local'],
    descripcion: 'La Reserva Natural Serranías de Yolaina está ubicada en el sureste de Nicaragua, en la Región de la Costa Caribe Sur. Se declaró área protegida en 1991 mediante el Decreto Ejecutivo 42-91, sobre la Declaración de Áreas Protegidas en varios Cerros Macizos Montañosos, Volcanes y Lagunas del País. Su entorno forma parte de la meseta central montañosa y se caracteriza por la producción turismo rural y la presencia de importantes recursos hídricos.',
    concesion_minera: 'Dentro del área protegida se otorgó <strong>1 lote de concesión minera</strong> a 1 empresa china que cubre el 26.27% de su superficie. La actividad minera en la Reserva Natural Serranías de Yolaina pone en riesgo sus principales ecosistemas de bosques húmedo tropical y nebliselva. Sus principales impactos serían el cambio de uso de suelo y deforestación, contaminación del suelo y fuentes hídricas, pérdida del hábitat de la fauna y la biodiversidad, y el turismo local.',
    paises: ['china'],
    concesiones: [
      // Lote según la leyenda del mapa del documento. ⚠️ FDR: empresa.
      { nombre: 'El Pijibaye', svg_id: 'el-pijibaye', empresa: '—', pais: 'china', hectareas: '4,533.8 dentro del área' },
    ],
    territorios_relacionados: [],
  },
];

function getArea(id) {
  return AREAS_PROTEGIDAS.find(a => a.id === id) || null;
}

function getBadgeClass(pais) {
  const clases = {
    china: 'badge-china',
    canada: 'badge-canada',
    colombia: 'badge-colombia',
    'reino-unido': 'badge-reino-unido',
    nacional: 'badge-nacional',
    reserva: 'badge-reserva',
    'sin-nombre': 'badge-sin-nombre',
  };
  return clases[pais] || 'badge-reserva';
}

function getLabelPais(pais) {
  const labels = {
    china: 'China',
    canada: 'Canadá',
    colombia: 'Colombia',
    'reino-unido': 'Reino Unido',
    nacional: 'Nicaragua',
    reserva: 'Reserva',
    'sin-nombre': 'Sin identificar',
  };
  return labels[pais] || pais;
}

/** Totales de portada — calculados, no escritos a mano. */
function getTotales() {
  const num = s => parseFloat(String(s).replace(/,/g, '')) || 0;
  const paises = new Set(AREAS_PROTEGIDAS.flatMap(a => a.paises || []));
  return {
    areas: AREAS_PROTEGIDAS.length,
    lotes: AREAS_PROTEGIDAS.reduce((s, a) => s + (a.stats?.concesiones || 0), 0),
    hectareas: AREAS_PROTEGIDAS.reduce((s, a) => s + num(a.stats?.hectareas_concesiones), 0),
    paises: paises.size,
  };
}

/**
 * Bandera circular del país (sprite img/banderas/banderas.svg; un <symbol> por
 * valor de `pais`, incluidos reserva y sin-nombre). Decorativa: va siempre junto
 * al nombre escrito, así que aria-hidden. `base` = ruta a la raíz del sitio.
 * Sprite y no emoji: Windows no dibuja emojis de bandera (muestra «CN»).
 */
function banderaSVG(pais, base = '../../') {
  return `<svg class="bandera" aria-hidden="true" focusable="false"><use href="${base}img/banderas/banderas.svg#${pais}"/></svg>`;
}

export { AREAS_PROTEGIDAS, SECCIONES, getArea, getBadgeClass, getLabelPais, getTotales, banderaSVG };
