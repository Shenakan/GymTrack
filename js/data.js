(function (global) {
  'use strict';

  function pose(overrides) {
    var base = {
      head: [160, 42],
      neck: [160, 58],
      shoulder: [160, 72],
      hip: [160, 128],
      elbow: [182, 98],
      wrist: [194, 122],
      elbowL: [138, 98],
      wristL: [126, 122],
      knee: [168, 168],
      ankle: [168, 206],
      kneeL: [152, 168],
      ankleL: [152, 206]
    };
    for (var k in overrides) {
      if (Object.prototype.hasOwnProperty.call(overrides, k)) {
        base[k] = overrides[k];
      }
    }
    return base;
  }

  var ANIMATION_PRESETS = {
    band_dislocation: {
      apparatus: 'band_overhead',
      tempo: { ecc: 1.6, pause: 0.3, con: 1.6 },
      keyframes: {
        start: pose({ head: [160, 48], neck: [160, 62], shoulder: [160, 76], hip: [160, 130], elbow: [190, 102], wrist: [204, 128], elbowL: [130, 102], wristL: [116, 128] }),
        end: pose({ head: [160, 48], neck: [160, 62], shoulder: [160, 76], hip: [160, 130], elbow: [198, 42], wrist: [212, 28], elbowL: [122, 42], wristL: [108, 28] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Sin encoger trapecio' }],
      angleGuides: [{ type: 'arc', anchor: 'shoulder', text: 'Codos extendidos' }],
      howTo: [
        'Sujeta una banda elástica con agarre amplio y brazos estirados.',
        'Lleva la banda por encima de la cabeza hasta atrás de forma fluida.'
      ],
      cautions: [
        'Evita arquear la zona lumbar al pasar los brazos arriba.',
        'Si sientes pinzamiento en el hombro, abre más el agarre.'
      ]
    },
    thoracic_rotation: {
      apparatus: 'mat',
      tempo: { ecc: 1.6, pause: 0.4, con: 1.4 },
      keyframes: {
        start: pose({ head: [214, 152], neck: [198, 156], shoulder: [188, 160], hip: [124, 162], elbow: [188, 184], wrist: [188, 206], elbowL: [176, 184], wristL: [176, 206], knee: [122, 204], ankle: [94, 206], kneeL: [132, 204], ankleL: [104, 206] }),
        end: pose({ head: [214, 146], neck: [198, 154], shoulder: [188, 158], hip: [124, 162], elbow: [188, 120], wrist: [188, 92], elbowL: [176, 184], wristL: [176, 206], knee: [122, 204], ankle: [94, 206], kneeL: [132, 204], ankleL: [104, 206] })
      },
      cautionZones: [{ joint: 'hip', label: 'Cadera estable' }],
      angleGuides: [{ type: 'line', from: [124, 162], to: [188, 158], text: 'Rota desde tórax' }],
      howTo: [
        'En cuadrupedia, apoya una mano firme y lleva la otra hacia el techo.',
        'Sigue la mano con la mirada exhalando al abrir el pecho.'
      ],
      cautions: [
        'No rotes la zona lumbar ni desplaces las caderas hacia los lados.'
      ]
    },
    band_pull_apart: {
      apparatus: 'band_horizontal',
      tempo: { ecc: 1.4, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ shoulder: [160, 74], hip: [160, 130], elbow: [176, 76], wrist: [188, 76], elbowL: [144, 76], wristL: [132, 76] }),
        end: pose({ shoulder: [160, 74], hip: [160, 130], elbow: [204, 76], wrist: [228, 76], elbowL: [116, 76], wristL: [92, 76] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Hombros abajo' }],
      angleGuides: [{ type: 'line', from: [92, 76], to: [228, 76], text: 'Retracción escapular' }],
      howTo: [
        'Brazos al frente a la altura del pecho con codos casi extendidos.',
        'Abre la banda juntando los omóplatos atrás sin elevar los hombros.'
      ],
      cautions: [
        'Evita hiperextender la espalda baja para completar la apertura.'
      ]
    },
    ankle_mobility: {
      apparatus: 'floor_wall',
      tempo: { ecc: 1.8, pause: 0.6, con: 1.2 },
      keyframes: {
        start: pose({ head: [152, 62], neck: [152, 78], shoulder: [150, 92], hip: [142, 144], elbow: [162, 118], wrist: [172, 136], elbowL: [140, 118], wristL: [150, 136], knee: [168, 174], ankle: [168, 208], kneeL: [126, 178], ankleL: [116, 208] }),
        end: pose({ head: [168, 66], neck: [168, 82], shoulder: [166, 96], hip: [158, 148], elbow: [182, 120], wrist: [192, 136], elbowL: [158, 120], wristL: [168, 136], knee: [196, 178], ankle: [168, 208], kneeL: [132, 182], ankleL: [116, 208] })
      },
      cautionZones: [{ joint: 'ankle', label: 'Talón pegado al suelo' }],
      angleGuides: [{ type: 'arc', anchor: 'ankle', text: 'Rodilla pasa punta' }],
      howTo: [
        'Adelanta la rodilla hacia adelante manteniendo toda la planta apoyada.',
        'Sostén 1 segundo al final de la dorsiflexión y regresa suave.'
      ],
      cautions: [
        'No despegues el talón ni dejes colapsar el arco del pie hacia adentro.'
      ]
    },
    glute_bridge: {
      apparatus: 'mat',
      tempo: { ecc: 1.6, pause: 0.5, con: 1.2 },
      keyframes: {
        start: pose({ head: [84, 198], neck: [98, 200], shoulder: [112, 202], hip: [156, 202], elbow: [126, 202], wrist: [144, 206], elbowL: [126, 202], wristL: [144, 206], knee: [188, 166], ankle: [212, 206], kneeL: [188, 166], ankleL: [212, 206] }),
        end: pose({ head: [84, 198], neck: [98, 200], shoulder: [112, 202], hip: [156, 164], elbow: [126, 202], wrist: [144, 206], elbowL: [126, 202], wristL: [144, 206], knee: [192, 162], ankle: [212, 206], kneeL: [192, 162], ankleL: [212, 206] })
      },
      cautionZones: [{ joint: 'hip', label: 'Aprieta glúteo sin arquear lumbar' }],
      angleGuides: [{ type: 'line', from: [112, 202], to: [192, 162], text: 'Línea hombro-cadera-rodilla' }],
      howTo: [
        'Empuja desde los talones elevando la pelvis hasta alinear torso y muslos.',
        'Contrae glúteos arriba durante medio segundo antes de bajar.'
      ],
      cautions: [
        'Evita empujar con la espalda baja hiperextendiendo la cintura.'
      ]
    },
    air_squat_pause: {
      apparatus: 'floor',
      tempo: { ecc: 2.0, pause: 0.8, con: 1.2 },
      keyframes: {
        start: pose({ head: [158, 42], neck: [158, 56], shoulder: [158, 70], hip: [154, 126], elbow: [176, 94], wrist: [194, 86], elbowL: [146, 94], wristL: [164, 86], knee: [164, 168], ankle: [160, 208], kneeL: [154, 168], ankleL: [152, 208] }),
        end: pose({ head: [166, 94], neck: [162, 108], shoulder: [158, 120], hip: [130, 166], elbow: [186, 122], wrist: [212, 114], elbowL: [176, 122], wristL: [204, 114], knee: [184, 166], ankle: [160, 208], kneeL: [176, 166], ankleL: [152, 208] })
      },
      cautionZones: [{ joint: 'knee', label: 'Rodillas siguen punta del pie' }],
      angleGuides: [{ type: 'line', from: [110, 166], to: [205, 166], text: 'Pausa controlada abajo' }],
      howTo: [
        'Desciende en 2 segundos manteniendo el pecho erguido y talones firmes.',
        'Pausa 1 segundo abajo abriendo caderas y sube empujando el suelo.'
      ],
      cautions: [
        'No dejes caer las rodillas hacia adentro (valgo) ni redondees el lumbar.'
      ]
    },
    band_ext_rotation: {
      apparatus: 'band_horizontal',
      tempo: { ecc: 1.6, pause: 0.3, con: 1.4 },
      keyframes: {
        start: pose({ shoulder: [160, 74], hip: [160, 130], elbow: [174, 104], wrist: [152, 104], elbowL: [142, 102], wristL: [142, 126] }),
        end: pose({ shoulder: [160, 74], hip: [160, 130], elbow: [174, 104], wrist: [206, 104], elbowL: [142, 102], wristL: [142, 126] })
      },
      cautionZones: [{ joint: 'elbow', label: 'Codo pegado al costado' }],
      angleGuides: [{ type: 'arc', anchor: 'elbow', text: 'Rotación pura ~90°' }],
      howTo: [
        'Mantén el codo pegado a las costillas flexionado a 90°.',
        'Rota el antebrazo hacia afuera activando el manguito rotador.'
      ],
      cautions: [
        'No separes el codo del tronco ni gires el torso para ganar recorrido.'
      ]
    },
    cat_camel: {
      apparatus: 'mat',
      tempo: { ecc: 1.8, pause: 0.3, con: 1.8 },
      keyframes: {
        start: pose({ head: [212, 146], neck: [198, 152], shoulder: [184, 152], hip: [122, 158], elbow: [184, 180], wrist: [184, 206], elbowL: [174, 180], wristL: [174, 206], knee: [122, 202], ankle: [94, 206], kneeL: [132, 202], ankleL: [104, 206] }),
        end: pose({ head: [210, 168], neck: [196, 158], shoulder: [184, 142], hip: [122, 152], elbow: [184, 178], wrist: [184, 206], elbowL: [174, 178], wristL: [174, 206], knee: [122, 202], ankle: [94, 206], kneeL: [132, 202], ankleL: [104, 206] })
      },
      cautionZones: [{ joint: 'neck', label: 'Movimiento suave vértebra a vértebra' }],
      angleGuides: [{ type: 'line', from: [122, 156], to: [184, 148], text: 'Flexión / Extensión' }],
      howTo: [
        'Alterna suavemente entre redondear la espalda empujando el suelo y extenderla.',
        'Coordina con la respiración sin forzar los extremos.'
      ],
      cautions: [
        'Evita rebotes rápidos o hiperextender el cuello hacia atrás.'
      ]
    },
    scapular_pushup: {
      apparatus: 'mat',
      tempo: { ecc: 1.5, pause: 0.4, con: 1.3 },
      keyframes: {
        start: pose({ head: [224, 148], neck: [210, 152], shoulder: [196, 156], hip: [136, 168], elbow: [196, 182], wrist: [196, 206], elbowL: [188, 182], wristL: [188, 206], knee: [102, 188], ankle: [74, 206], kneeL: [102, 188], ankleL: [74, 206] }),
        end: pose({ head: [224, 156], neck: [210, 160], shoulder: [196, 166], hip: [136, 168], elbow: [196, 184], wrist: [196, 206], elbowL: [188, 184], wristL: [188, 206], knee: [102, 188], ankle: [74, 206], kneeL: [102, 188], ankleL: [74, 206] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Codos bloqueados rectos' }],
      angleGuides: [{ type: 'line', from: [74, 206], to: [196, 160], text: 'Solo escápulas' }],
      howTo: [
        'En plancha alta con brazos estirados, junta y separa los omóplatos.',
        'Activa el serrato anterior empujando el suelo en la fase alta.'
      ],
      cautions: [
        'No flexiones los codos ni dejes caer la cadera.'
      ]
    },
    hip_hinge_dowel: {
      apparatus: 'dowel',
      tempo: { ecc: 2.0, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [158, 42], neck: [158, 56], shoulder: [156, 70], hip: [154, 126], elbow: [166, 90], wrist: [150, 62], elbowL: [148, 98], wristL: [148, 124], knee: [160, 168], ankle: [158, 208], kneeL: [152, 168], ankleL: [150, 208] }),
        end: pose({ head: [204, 78], neck: [192, 86], shoulder: [180, 94], hip: [130, 124], elbow: [186, 108], wrist: [176, 82], elbowL: [140, 114], wristL: [126, 120], knee: [158, 166], ankle: [158, 208], kneeL: [150, 166], ankleL: [150, 208] })
      },
      cautionZones: [{ joint: 'hip', label: '3 puntos de contacto en espalda' }],
      angleGuides: [{ type: 'line', from: [130, 124], to: [204, 78], text: 'Espalda neutra' }],
      howTo: [
        'Lleva las caderas hacia atrás con rodillas semiflexionadas.',
        'Mantén cabeza, espalda alta y sacro en línea recta durante toda la bisagra.'
      ],
      cautions: [
        'Si se redondea la espalda baja, limita la profundidad hasta donde controles.'
      ]
    },
    worlds_greatest_stretch: {
      apparatus: 'mat',
      tempo: { ecc: 1.8, pause: 0.6, con: 1.4 },
      keyframes: {
        start: pose({ head: [208, 134], neck: [194, 140], shoulder: [182, 148], hip: [138, 162], elbow: [184, 178], wrist: [184, 206], elbowL: [172, 178], wristL: [172, 206], knee: [184, 164], ankle: [188, 206], kneeL: [112, 190], ankleL: [84, 206] }),
        end: pose({ head: [208, 128], neck: [194, 136], shoulder: [182, 144], hip: [138, 160], elbow: [184, 108], wrist: [184, 78], elbowL: [172, 178], wristL: [172, 206], knee: [184, 164], ankle: [188, 206], kneeL: [112, 190], ankleL: [84, 206] })
      },
      cautionZones: [{ joint: 'hip', label: 'Abertura de cadera controlada' }],
      angleGuides: [{ type: 'line', from: [184, 206], to: [184, 78], text: 'Cadera + rotación' }],
      howTo: [
        'Desde zancada larga, baja el codo interno hacia el pie y luego abre el brazo al techo.',
        'Realiza repeticiones fluidas por cada lado.'
      ],
      cautions: [
        'Mantén el pie delantero apoyado por completo sin forzar la rodilla.'
      ]
    },
    bird_dog: {
      apparatus: 'mat',
      tempo: { ecc: 1.6, pause: 0.6, con: 1.4 },
      keyframes: {
        start: pose({ head: [212, 148], neck: [198, 152], shoulder: [186, 156], hip: [124, 160], elbow: [186, 182], wrist: [186, 206], elbowL: [178, 182], wristL: [178, 206], knee: [124, 202], ankle: [94, 206], kneeL: [134, 202], ankleL: [104, 206] }),
        end: pose({ head: [212, 148], neck: [198, 152], shoulder: [186, 156], hip: [124, 160], elbow: [216, 154], wrist: [246, 154], elbowL: [178, 182], wristL: [178, 206], knee: [88, 160], ankle: [58, 160], kneeL: [134, 202], ankleL: [104, 206] })
      },
      cautionZones: [{ joint: 'hip', label: 'Pelvis nivelada sin rotar' }],
      angleGuides: [{ type: 'line', from: [58, 160], to: [246, 154], text: 'Extensión neutra' }],
      howTo: [
        'Extiende brazo y pierna opuestos alargando el cuerpo sin subir la pierna de más.',
        'Activa el abdomen para que la zona lumbar quede quieta.'
      ],
      cautions: [
        'Evita arquear la espalda baja al estirar la pierna hacia atrás.'
      ]
    },
    bench_press: {
      apparatus: 'bench_barbell',
      tempo: { ecc: 2.0, pause: 0.4, con: 1.1 },
      keyframes: {
        start: pose({ head: [98, 144], neck: [110, 148], shoulder: [122, 152], hip: [178, 154], elbow: [124, 114], wrist: [124, 78], elbowL: [124, 114], wristL: [124, 78], knee: [210, 162], ankle: [214, 206], kneeL: [210, 162], ankleL: [214, 206] }),
        end: pose({ head: [98, 144], neck: [110, 148], shoulder: [122, 152], hip: [178, 154], elbow: [132, 168], wrist: [132, 134], elbowL: [132, 168], wristL: [132, 134], knee: [210, 162], ankle: [214, 206], kneeL: [210, 162], ankleL: [214, 206] })
      },
      cautionZones: [
        { joint: 'shoulder', label: 'Retracción escapular' },
        { joint: 'wrist', label: 'Muñecas alineadas' }
      ],
      angleGuides: [{ type: 'line', from: [124, 78], to: [132, 134], text: 'Bajada al pecho medio' }],
      howTo: [
        'Junta los omóplatos contra el banco y apoya ambos pies firmes en el suelo.',
        'Desciende la barra de forma controlada hasta rozar el pecho medio y empuja arriba.'
      ],
      cautions: [
        'Evita abrir los codos a 90° en T para proteger la cápsula anterior del hombro.',
        'No rebotes la barra contra el esternón ni despegues los glúteos del banco.'
      ]
    },
    db_row: {
      apparatus: 'bench_dumbbell',
      tempo: { ecc: 2.0, pause: 0.3, con: 1.2 },
      keyframes: {
        start: pose({ head: [214, 128], neck: [200, 132], shoulder: [186, 136], hip: [122, 144], elbow: [186, 174], wrist: [186, 202], elbowL: [180, 154], wristL: [180, 164], knee: [122, 174], ankle: [94, 178], kneeL: [110, 182], ankleL: [106, 208] }),
        end: pose({ head: [214, 128], neck: [200, 132], shoulder: [186, 136], hip: [122, 144], elbow: [158, 124], wrist: [166, 152], elbowL: [180, 154], wristL: [180, 164], knee: [122, 174], ankle: [94, 178], kneeL: [110, 182], ankleL: [106, 208] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Tracción hacia la cadera' }],
      angleGuides: [{ type: 'line', from: [186, 202], to: [166, 152], text: 'Arco hacia el bolsillo' }],
      howTo: [
        'Apoya rodilla y mano contraria en el banco con espalda paralela al suelo.',
        'Tira de la mancuerna llevando el codo hacia la cadera, no hacia el techo.'
      ],
      cautions: [
        'No rotes el torso en exceso ni encojas el hombro hacia la oreja.'
      ]
    },
    incline_db_press: {
      apparatus: 'incline_bench_db',
      tempo: { ecc: 2.2, pause: 0.4, con: 1.1 },
      keyframes: {
        start: pose({ head: [112, 102], neck: [120, 114], shoulder: [128, 124], hip: [168, 164], elbow: [134, 92], wrist: [136, 62], elbowL: [134, 92], wristL: [136, 62], knee: [204, 174], ankle: [208, 208], kneeL: [204, 174], ankleL: [208, 208] }),
        end: pose({ head: [112, 102], neck: [120, 114], shoulder: [128, 124], hip: [168, 164], elbow: [134, 144], wrist: [142, 116], elbowL: [134, 144], wristL: [142, 116], knee: [204, 174], ankle: [208, 208], kneeL: [204, 174], ankleL: [208, 208] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Banco a ~30° · codos a 45°' }],
      angleGuides: [{ type: 'line', from: [128, 124], to: [168, 164], text: 'Inclinación 30°' }],
      howTo: [
        'Ajusta el banco a ~30° para priorizar la porción clavicular del pectoral.',
        'Baja las mancuernas controladamente buscando estiramiento profundo abajo.'
      ],
      cautions: [
        'No uses inclinación excesiva (>45°) si quieres priorizar pecho sobre deltoides.'
      ]
    },
    lat_pulldown: {
      apparatus: 'pulldown_machine',
      tempo: { ecc: 2.2, pause: 0.4, con: 1.1 },
      keyframes: {
        start: pose({ head: [160, 88], neck: [160, 100], shoulder: [160, 112], hip: [158, 162], elbow: [176, 70], wrist: [184, 42], elbowL: [144, 70], wristL: [136, 42], knee: [192, 166], ankle: [194, 206], kneeL: [192, 166], ankleL: [194, 206] }),
        end: pose({ head: [156, 88], neck: [156, 100], shoulder: [154, 114], hip: [158, 162], elbow: [176, 134], wrist: [178, 102], elbowL: [144, 134], wristL: [142, 102], knee: [192, 166], ankle: [194, 206], kneeL: [192, 166], ankleL: [194, 206] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Deprime escápulas antes de tirar' }],
      angleGuides: [{ type: 'line', from: [184, 42], to: [178, 102], text: 'Barra hacia clavícula' }],
      howTo: [
        'Agarra la barra ligeramente más ancho que los hombros y fija las rodillas.',
        'Lleva los codos hacia abajo y adentro acercando la barra a la clavícula.'
      ],
      cautions: [
        'Evita balancear el torso hacia atrás para usar inercia.'
      ]
    },
    lateral_raise: {
      apparatus: 'dumbbells_standing',
      tempo: { ecc: 2.0, pause: 0.3, con: 1.1 },
      keyframes: {
        start: pose({ head: [160, 44], neck: [160, 58], shoulder: [160, 72], hip: [160, 128], elbow: [176, 102], wrist: [178, 132], elbowL: [144, 102], wristL: [142, 132] }),
        end: pose({ head: [160, 44], neck: [160, 58], shoulder: [160, 72], hip: [160, 128], elbow: [204, 72], wrist: [232, 74], elbowL: [116, 72], wristL: [88, 74] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Plano escapular (~30° al frente)' }],
      angleGuides: [{ type: 'line', from: [88, 74], to: [232, 74], text: 'Hasta paralelo al suelo' }],
      howTo: [
        'Eleva las mancuernas hacia los lados ligeramente adelantadas (plano escapular).',
        'Controla el descenso en 2 segundos manteniendo ligera flexión de codo.'
      ],
      cautions: [
        'No encojas el trapecio ni balancees la cadera para impulsar el peso.'
      ]
    },
    biceps_curl: {
      apparatus: 'dumbbell_curl',
      tempo: { ecc: 2.2, pause: 0.3, con: 1.1 },
      keyframes: {
        start: pose({ head: [158, 44], neck: [158, 58], shoulder: [158, 72], hip: [158, 128], elbow: [164, 104], wrist: [166, 136], elbowL: [154, 104], wristL: [156, 136], knee: [164, 168], ankle: [162, 208], kneeL: [154, 168], ankleL: [154, 208] }),
        end: pose({ head: [158, 44], neck: [158, 58], shoulder: [158, 72], hip: [158, 128], elbow: [172, 102], wrist: [186, 74], elbowL: [162, 102], wristL: [176, 74], knee: [164, 168], ankle: [162, 208], kneeL: [154, 168], ankleL: [154, 208] })
      },
      cautionZones: [{ joint: 'elbow', label: 'Estabiliza codos al costado' }],
      angleGuides: [{ type: 'arc', anchor: 'elbow', text: 'Flexión pura de codo' }],
      howTo: [
        'Mantén los codos cerca del torso con palmas mirando hacia adelante.',
        'Sube la carga contrayendo el bíceps y baja estirando por completo.'
      ],
      cautions: [
        'Evita balancear la espalda o adelantar en exceso los codos al inicio del tirón.'
      ]
    },
    squat: {
      apparatus: 'barbell_squat',
      tempo: { ecc: 2.4, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [158, 42], neck: [158, 56], shoulder: [158, 70], hip: [154, 126], elbow: [150, 92], wrist: [156, 68], elbowL: [144, 92], wristL: [150, 68], knee: [164, 168], ankle: [160, 208], kneeL: [156, 168], ankleL: [154, 208] }),
        end: pose({ head: [168, 86], neck: [162, 98], shoulder: [154, 110], hip: [130, 152], elbow: [146, 128], wrist: [152, 106], elbowL: [140, 128], wristL: [146, 106], knee: [182, 156], ankle: [160, 208], kneeL: [176, 156], ankleL: [154, 208] })
      },
      cautionZones: [
        { joint: 'knee', label: 'Rodillas alineadas con pies' },
        { joint: 'hip', label: 'Bracing abdominal 360°' }
      ],
      angleGuides: [{ type: 'line', from: [108, 156], to: [204, 156], text: 'Paralelo o más profundo' }],
      howTo: [
        'Inhala profundo creando presión abdominal y desciende flexionando cadera y rodillas a la vez.',
        'Mantén el centro de gravedad sobre la mitad del pie y sube con fuerza.'
      ],
      cautions: [
        'Evita que los talones se levanten o la espalda baja pierda neutralidad al fondo.'
      ]
    },
    leg_press: {
      apparatus: 'leg_press_machine',
      tempo: { ecc: 2.4, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [98, 134], neck: [106, 146], shoulder: [112, 156], hip: [138, 184], elbow: [128, 174], wrist: [142, 184], elbowL: [128, 174], wristL: [142, 184], knee: [176, 146], ankle: [210, 116], kneeL: [176, 146], ankleL: [210, 116] }),
        end: pose({ head: [98, 134], neck: [106, 146], shoulder: [112, 156], hip: [138, 184], elbow: [128, 174], wrist: [142, 184], elbowL: [128, 174], wristL: [142, 184], knee: [150, 132], ankle: [176, 104], kneeL: [150, 132], ankleL: [176, 104] })
      },
      cautionZones: [
        { joint: 'hip', label: 'Sacro pegado al respaldo' },
        { joint: 'knee', label: 'Sin bloqueo violento' }
      ],
      angleGuides: [{ type: 'arc', anchor: 'knee', text: 'Máxima flexión sin despegar lumbar' }],
      howTo: [
        'Coloca los pies al ancho de hombros y baja la plataforma controlando 2-3 segundos.',
        'Empuja con todo el pie hasta casi extender las rodillas sin bloquearlas.'
      ],
      cautions: [
        'Detén la bajada justo antes de que los glúteos o el lumbar se despeguen del asiento.'
      ]
    },
    lying_leg_curl: {
      apparatus: 'lying_curl_machine',
      tempo: { ecc: 2.2, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [222, 142], neck: [208, 146], shoulder: [194, 148], hip: [148, 152], elbow: [204, 166], wrist: [214, 176], elbowL: [204, 166], wristL: [214, 176], knee: [110, 154], ankle: [74, 154], kneeL: [110, 154], ankleL: [74, 154] }),
        end: pose({ head: [222, 142], neck: [208, 146], shoulder: [194, 148], hip: [148, 152], elbow: [204, 166], wrist: [214, 176], elbowL: [204, 166], wristL: [214, 176], knee: [110, 154], ankle: [130, 120], kneeL: [110, 154], ankleL: [130, 120] })
      },
      cautionZones: [{ joint: 'hip', label: 'Pelvis pegada al banco' }],
      angleGuides: [{ type: 'arc', anchor: 'knee', text: 'Flexión completa de rodilla' }],
      howTo: [
        'Alinea las rodillas con el eje de la máquina y presiona la cadera contra el banco.',
        'Flexiona llevando el rodillo hacia los glúteos y baja en 2 segundos.'
      ],
      cautions: [
        'No levantes los glúteos del banco al iniciar la tracción.'
      ]
    },
    seated_leg_curl: {
      apparatus: 'seated_curl_machine',
      tempo: { ecc: 2.4, pause: 0.5, con: 1.2 },
      keyframes: {
        start: pose({ head: [118, 86], neck: [120, 100], shoulder: [122, 114], hip: [126, 156], elbow: [140, 134], wrist: [156, 146], elbowL: [140, 134], wristL: [156, 146], knee: [176, 154], ankle: [212, 154], kneeL: [176, 154], ankleL: [212, 154] }),
        end: pose({ head: [118, 86], neck: [120, 100], shoulder: [122, 114], hip: [126, 156], elbow: [140, 134], wrist: [156, 146], elbowL: [140, 134], wristL: [156, 146], knee: [176, 154], ankle: [154, 198], kneeL: [176, 154], ankleL: [154, 198] })
      },
      cautionZones: [
        { joint: 'hip', label: 'Cadera a ~90° (estira isquios)' },
        { joint: 'knee', label: 'Control en extensión' }
      ],
      angleGuides: [{ type: 'arc', anchor: 'hip', text: 'Cadera flexionada ~90°' }],
      howTo: [
        'Fija la almohadilla sobre los muslos manteniendo la cadera flexionada a ~90°.',
        'Flexiona con fuerza abajo y controla la subida hasta sentir estiramiento en isquiotibiales.'
      ],
      cautions: [
        'Mantén la espalda apoyada sin despegar las caderas durante el tirón.'
      ]
    },
    lunge: {
      apparatus: 'dumbbells_standing',
      tempo: { ecc: 2.0, pause: 0.3, con: 1.2 },
      keyframes: {
        start: pose({ head: [158, 42], neck: [158, 56], shoulder: [158, 70], hip: [156, 126], elbow: [164, 98], wrist: [166, 126], elbowL: [150, 98], wristL: [150, 126], knee: [176, 166], ankle: [184, 208], kneeL: [136, 168], ankleL: [128, 208] }),
        end: pose({ head: [164, 72], neck: [162, 86], shoulder: [160, 98], hip: [152, 148], elbow: [166, 124], wrist: [168, 152], elbowL: [152, 124], wristL: [152, 152], knee: [188, 156], ankle: [188, 208], kneeL: [138, 188], ankleL: [108, 206] })
      },
      cautionZones: [{ joint: 'knee', label: 'Rodilla delantera alineada' }],
      angleGuides: [{ type: 'line', from: [188, 156], to: [188, 208], text: 'Zancada estable' }],
      howTo: [
        'Da un paso cómodo y desciende verticalmente hasta acercar la rodilla trasera al suelo.',
        'Empuja con el pie delantero para volver arriba.'
      ],
      cautions: [
        'No golpees el suelo con la rodilla trasera ni cruces los pies en línea estrecha.'
      ]
    },
    standing_calf_raise: {
      apparatus: 'calf_step',
      tempo: { ecc: 2.4, pause: 0.8, con: 1.2 },
      keyframes: {
        start: pose({ head: [160, 46], neck: [160, 60], shoulder: [160, 74], hip: [160, 130], elbow: [166, 102], wrist: [166, 130], elbowL: [154, 102], wristL: [154, 130], knee: [162, 166], ankle: [158, 198], kneeL: [156, 166], ankleL: [154, 198] }),
        end: pose({ head: [160, 36], neck: [160, 50], shoulder: [160, 64], hip: [160, 120], elbow: [166, 92], wrist: [166, 120], elbowL: [154, 92], wristL: [154, 120], knee: [162, 158], ankle: [158, 186], kneeL: [156, 158], ankleL: [154, 186] })
      },
      cautionZones: [{ joint: 'ankle', label: 'Pausa 1s en estiramiento abajo' }],
      angleGuides: [{ type: 'line', from: [158, 186], to: [158, 206], text: 'Rango completo de tobillo' }],
      howTo: [
        'Baja los talones por debajo del escalón y pausa 1 segundo sintiendo el gemelo estirado.',
        'Sube explosivo sobre los metatarsos sin rebotar.'
      ],
      cautions: [
        'Evita rebotes rápidos en el tendón de Aquiles; prioriza control y pausa.'
      ]
    },
    plank: {
      apparatus: 'mat',
      tempo: { ecc: 1.5, pause: 1.5, con: 1.5 },
      keyframes: {
        start: pose({ head: [224, 160], neck: [210, 164], shoulder: [196, 168], hip: [140, 174], elbow: [196, 202], wrist: [216, 206], elbowL: [190, 202], wristL: [210, 206], knee: [104, 188], ankle: [74, 206], kneeL: [104, 188], ankleL: [74, 206] }),
        end: pose({ head: [224, 158], neck: [210, 162], shoulder: [196, 166], hip: [140, 170], elbow: [196, 202], wrist: [216, 206], elbowL: [190, 202], wristL: [210, 206], knee: [104, 186], ankle: [74, 206], kneeL: [104, 186], ankleL: [74, 206] })
      },
      cautionZones: [{ joint: 'hip', label: 'Glúteo y abdomen activos' }],
      angleGuides: [{ type: 'line', from: [74, 206], to: [210, 164], text: 'Línea recta estable' }],
      howTo: [
        'Alinea orejas, hombros, caderas y tobillos contrayendo abdomen y glúteos.',
        'Respira de forma continua manteniendo la pelvis en retroversión neutra.'
      ],
      cautions: [
        'Detén la serie si la espalda baja empieza a colapsar hacia el suelo.'
      ]
    },
    overhead_db_press: {
      apparatus: 'seated_bench_db',
      tempo: { ecc: 2.0, pause: 0.3, con: 1.2 },
      keyframes: {
        start: pose({ head: [158, 56], neck: [158, 70], shoulder: [158, 84], hip: [154, 146], elbow: [180, 94], wrist: [182, 68], elbowL: [136, 94], wristL: [134, 68], knee: [176, 158], ankle: [178, 206], kneeL: [144, 158], ankleL: [142, 206] }),
        end: pose({ head: [158, 56], neck: [158, 70], shoulder: [158, 84], hip: [154, 146], elbow: [174, 58], wrist: [170, 32], elbowL: [142, 58], wristL: [146, 32], knee: [176, 158], ankle: [178, 206], kneeL: [144, 158], ankleL: [142, 206] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Codos ligeramente adelante (~30°)' }],
      angleGuides: [{ type: 'line', from: [182, 68], to: [170, 32], text: 'Empuje vertical limpio' }],
      howTo: [
        'Siéntate con espalda apoyada, antebrazos verticales y codos levemente hacia adelante.',
        'Empuja arriba sin chocar las mancuernas y desciende hasta la altura de orejas.'
      ],
      cautions: [
        'No arquees la zona lumbar para ayudarte a subir la carga.'
      ]
    },
    seated_cable_row: {
      apparatus: 'cable_row',
      tempo: { ecc: 2.0, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [144, 92], neck: [140, 104], shoulder: [136, 116], hip: [128, 166], elbow: [164, 128], wrist: [192, 134], elbowL: [164, 128], wristL: [192, 134], knee: [166, 168], ankle: [204, 166], kneeL: [166, 168], ankleL: [204, 166] }),
        end: pose({ head: [128, 92], neck: [128, 104], shoulder: [128, 116], hip: [128, 166], elbow: [108, 134], wrist: [134, 140], elbowL: [108, 134], wristL: [134, 140], knee: [166, 168], ankle: [204, 166], kneeL: [166, 168], ankleL: [204, 166] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Hombros lejos de orejas' }],
      angleGuides: [{ type: 'line', from: [192, 134], to: [134, 140], text: 'Tira hacia el abdomen' }],
      howTo: [
        'Mantén el pecho firme y lleva el agarre neutro hacia el ombligo juntando escápulas.',
        'Estira hacia adelante de forma controlada sintiendo la espalda media.'
      ],
      cautions: [
        'Evita balancear el tronco atrás en cada repetición.'
      ]
    },
    cable_fly: {
      apparatus: 'cable_fly_station',
      tempo: { ecc: 2.2, pause: 0.4, con: 1.1 },
      keyframes: {
        start: pose({ head: [160, 44], neck: [160, 58], shoulder: [160, 72], hip: [160, 128], elbow: [200, 82], wrist: [228, 86], elbowL: [120, 82], wristL: [92, 86] }),
        end: pose({ head: [160, 44], neck: [160, 58], shoulder: [160, 72], hip: [160, 128], elbow: [182, 84], wrist: [168, 88], elbowL: [138, 84], wristL: [152, 88] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Ligera flexión fija de codo' }],
      angleGuides: [{ type: 'line', from: [92, 86], to: [168, 88], text: 'Aducción horizontal' }],
      howTo: [
        'Con ligera flexión fija en codos, junta las manos al frente como abrazando un árbol.',
        'Abre controladamente hasta sentir estiramiento en el pectoral.'
      ],
      cautions: [
        'No lleves los brazos demasiado atrás si notas tensión en la parte anterior del hombro.'
      ]
    },
    face_pull: {
      apparatus: 'cable_high',
      tempo: { ecc: 1.8, pause: 0.5, con: 1.1 },
      keyframes: {
        start: pose({ head: [148, 46], neck: [148, 60], shoulder: [148, 74], hip: [148, 128], elbow: [182, 68], wrist: [212, 62], elbowL: [176, 68], wristL: [206, 62] }),
        end: pose({ head: [148, 46], neck: [148, 60], shoulder: [148, 74], hip: [148, 128], elbow: [122, 68], wrist: [138, 52], elbowL: [122, 68], wristL: [138, 52] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Rotación externa al final' }],
      angleGuides: [{ type: 'line', from: [212, 62], to: [138, 52], text: 'Tira hacia frente/ojos' }],
      howTo: [
        'Tira de la cuerda hacia la frente separando las puntas y rotando los pulgares atrás.',
        'Pausa medio segundo activando deltoides posterior y manguito.'
      ],
      cautions: [
        'Usa peso moderado para no compensar con la espalda baja.'
      ]
    },
    triceps_pushdown: {
      apparatus: 'cable_high',
      tempo: { ecc: 2.0, pause: 0.3, con: 1.1 },
      keyframes: {
        start: pose({ head: [148, 46], neck: [148, 60], shoulder: [148, 74], hip: [148, 128], elbow: [152, 102], wrist: [172, 82], elbowL: [146, 102], wristL: [168, 82] }),
        end: pose({ head: [148, 46], neck: [148, 60], shoulder: [148, 74], hip: [148, 128], elbow: [152, 102], wrist: [158, 134], elbowL: [146, 102], wristL: [152, 134] })
      },
      cautionZones: [{ joint: 'elbow', label: 'Codos fijos al costado' }],
      angleGuides: [{ type: 'arc', anchor: 'elbow', text: 'Extensión completa abajo' }],
      howTo: [
        'Fija los codos junto a las costillas y extiende el antebrazo hasta abajo.',
        'Controla el retorno flexionando el codo por encima de 90°.'
      ],
      cautions: [
        'Evita adelantar o abrir los codos usando impulso de hombros.'
      ]
    },
    triceps_overhead: {
      apparatus: 'cable_overhead',
      tempo: { ecc: 2.4, pause: 0.5, con: 1.1 },
      keyframes: {
        start: pose({ head: [154, 48], neck: [152, 62], shoulder: [150, 76], hip: [146, 130], elbow: [162, 46], wrist: [140, 62], elbowL: [156, 46], wristL: [134, 62] }),
        end: pose({ head: [154, 48], neck: [152, 62], shoulder: [150, 76], hip: [146, 130], elbow: [166, 44], wrist: [194, 34], elbowL: [160, 44], wristL: [188, 34] })
      },
      cautionZones: [{ joint: 'elbow', label: 'Estiramiento profundo cabeza larga' }],
      angleGuides: [{ type: 'arc', anchor: 'elbow', text: 'Hombro flexionado ~150°' }],
      howTo: [
        'Inclina ligeramente el torso con brazos por encima de la cabeza para estirar el tríceps.',
        'Extiende manteniendo los codos apuntando hacia arriba y controla el estiramiento atrás.'
      ],
      cautions: [
        'Usa algo menos de carga que en polea estándar; prioriza el estiramiento profundo sin forzar el hombro.'
      ]
    },
    hammer_curl: {
      apparatus: 'dumbbell_curl',
      tempo: { ecc: 2.2, pause: 0.3, con: 1.1 },
      keyframes: {
        start: pose({ head: [158, 44], neck: [158, 58], shoulder: [158, 72], hip: [158, 128], elbow: [162, 104], wrist: [164, 136], elbowL: [154, 104], wristL: [156, 136] }),
        end: pose({ head: [158, 44], neck: [158, 58], shoulder: [158, 72], hip: [158, 128], elbow: [166, 102], wrist: [186, 76], elbowL: [158, 102], wristL: [178, 76] })
      },
      cautionZones: [{ joint: 'elbow', label: 'Agarre neutro · codo quieto' }],
      angleGuides: [{ type: 'arc', anchor: 'elbow', text: 'Braquial y braquiorradial' }],
      howTo: [
        'Sujeta las mancuernas con agarre neutro (pulgares arriba) y codos estables.',
        'Sube sin girar la muñeca y baja en 2 segundos.'
      ],
      cautions: [
        'Evita balanceo lumbar en las últimas repeticiones.'
      ]
    },
    incline_curl: {
      apparatus: 'incline_bench_db',
      tempo: { ecc: 2.5, pause: 0.5, con: 1.1 },
      keyframes: {
        start: pose({ head: [118, 92], neck: [124, 104], shoulder: [130, 118], hip: [164, 164], elbow: [122, 148], wrist: [118, 180], elbowL: [122, 148], wristL: [118, 180], knee: [204, 174], ankle: [208, 208], kneeL: [204, 174], ankleL: [208, 208] }),
        end: pose({ head: [118, 92], neck: [124, 104], shoulder: [130, 118], hip: [164, 164], elbow: [126, 146], wrist: [148, 122], elbowL: [126, 146], wristL: [148, 122], knee: [204, 174], ankle: [208, 208], kneeL: [204, 174], ankleL: [208, 208] })
      },
      cautionZones: [{ joint: 'shoulder', label: 'Húmero detrás del torso' }],
      angleGuides: [{ type: 'arc', anchor: 'elbow', text: 'Máximo estiramiento bíceps' }],
      howTo: [
        'En banco inclinado a 45°, deja colgar los brazos atrás antes de iniciar cada flexión.',
        'Flexiona sin adelantar los codos manteniendo la tensión en estiramiento.'
      ],
      cautions: [
        'No fuerces la extensión si notas molestia en la cabeza anterior del hombro.'
      ]
    },
    rdl: {
      apparatus: 'barbell_rdl',
      tempo: { ecc: 2.4, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [158, 42], neck: [158, 56], shoulder: [158, 70], hip: [156, 126], elbow: [164, 98], wrist: [168, 128], elbowL: [154, 98], wristL: [158, 128], knee: [162, 168], ankle: [160, 208], kneeL: [154, 168], ankleL: [152, 208] }),
        end: pose({ head: [204, 78], neck: [192, 86], shoulder: [180, 94], hip: [130, 124], elbow: [182, 126], wrist: [182, 156], elbowL: [176, 126], wristL: [176, 156], knee: [158, 166], ankle: [158, 208], kneeL: [150, 166], ankleL: [150, 208] })
      },
      cautionZones: [
        { joint: 'hip', label: 'Bisagra de cadera atrás' },
        { joint: 'knee', label: 'Rodilla fija ~15-20°' }
      ],
      angleGuides: [{ type: 'line', from: [182, 156], to: [168, 128], text: 'Barra pegada a muslos' }],
      howTo: [
        'Desbloquea suavemente las rodillas y empuja las caderas hacia atrás manteniendo la barra pegada.',
        'Detente debajo de la rodilla cuando sientas tensión máxima en isquiotibiales y sube apretando glúteos.'
      ],
      cautions: [
        'Nunca permitas que la columna lumbar se redondee por querer bajar más la barra.'
      ]
    },
    hip_thrust: {
      apparatus: 'bench_hip_thrust',
      tempo: { ecc: 2.0, pause: 0.6, con: 1.1 },
      keyframes: {
        start: pose({ head: [104, 140], neck: [112, 150], shoulder: [120, 160], hip: [162, 190], elbow: [132, 174], wrist: [156, 184], elbowL: [132, 174], wristL: [156, 184], knee: [196, 162], ankle: [212, 206], kneeL: [196, 162], ankleL: [212, 206] }),
        end: pose({ head: [104, 134], neck: [112, 144], shoulder: [120, 152], hip: [162, 156], elbow: [132, 158], wrist: [158, 154], elbowL: [132, 158], wristL: [158, 154], knee: [198, 158], ankle: [212, 206], kneeL: [198, 158], ankleL: [212, 206] })
      },
      cautionZones: [{ joint: 'hip', label: 'Retroversión pélvica arriba' }],
      angleGuides: [{ type: 'line', from: [120, 152], to: [198, 158], text: 'Tibia vertical a 90°' }],
      howTo: [
        'Apoya los omóplatos en el banco con barbilla recogida y pies firmes.',
        'Empuja arriba hasta alinear torso y muslos sosteniendo 0.5s en contracción.'
      ],
      cautions: [
        'No mires al techo arqueando cuello y lumbar; mantén costillas cerradas.'
      ]
    },
    bulgarian_split_squat: {
      apparatus: 'bulgarian_bench',
      tempo: { ecc: 2.2, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [166, 46], neck: [164, 60], shoulder: [162, 74], hip: [158, 128], elbow: [168, 102], wrist: [170, 130], elbowL: [154, 102], wristL: [154, 130], knee: [184, 166], ankle: [188, 208], kneeL: [132, 166], ankleL: [104, 162] }),
        end: pose({ head: [174, 78], neck: [170, 92], shoulder: [166, 104], hip: [154, 152], elbow: [172, 128], wrist: [174, 156], elbowL: [158, 128], wristL: [158, 156], knee: [192, 156], ankle: [188, 208], kneeL: [138, 186], ankleL: [104, 162] })
      },
      cautionZones: [{ joint: 'knee', label: 'Rodilla alineada · pie estable' }],
      angleGuides: [{ type: 'line', from: [166, 104], to: [154, 152], text: 'Torso ligeramente inclinado' }],
      howTo: [
        'Apoya el empeine trasero en el banco y baja controladamente flexionando cadera y rodilla delantera.',
        'Empuja fuerte a través de toda la planta del pie adelantado.'
      ],
      cautions: [
        'Evita que la rodilla delantera colapse hacia adentro al subir.'
      ]
    },
    leg_extension: {
      apparatus: 'leg_ext_machine',
      tempo: { ecc: 2.2, pause: 0.4, con: 1.2 },
      keyframes: {
        start: pose({ head: [118, 86], neck: [120, 100], shoulder: [122, 114], hip: [126, 156], elbow: [138, 136], wrist: [148, 154], elbowL: [138, 136], wristL: [148, 154], knee: [172, 156], ankle: [164, 202], kneeL: [172, 156], ankleL: [164, 202] }),
        end: pose({ head: [118, 86], neck: [120, 100], shoulder: [122, 114], hip: [126, 156], elbow: [138, 136], wrist: [148, 154], elbowL: [138, 136], wristL: [148, 154], knee: [172, 156], ankle: [212, 156], kneeL: [172, 156], ankleL: [212, 156] })
      },
      cautionZones: [{ joint: 'knee', label: 'Alineado al eje de máquina' }],
      angleGuides: [{ type: 'arc', anchor: 'knee', text: 'Extensión controlada' }],
      howTo: [
        'Ajusta el respaldo para que la rodilla coincida con el eje de giro de la máquina.',
        'Extiende completo arriba y baja lento en 2-3 segundos.'
      ],
      cautions: [
        'No lances el peso con patadas bruscas al inicio.'
      ]
    },
    seated_calf_raise: {
      apparatus: 'seated_calf_machine',
      tempo: { ecc: 2.4, pause: 0.8, con: 1.2 },
      keyframes: {
        start: pose({ head: [126, 86], neck: [126, 100], shoulder: [126, 114], hip: [126, 156], elbow: [144, 134], wrist: [162, 146], elbowL: [144, 134], wristL: [162, 146], knee: [172, 154], ankle: [172, 202], kneeL: [172, 154], ankleL: [172, 202] }),
        end: pose({ head: [126, 86], neck: [126, 100], shoulder: [126, 114], hip: [126, 156], elbow: [144, 134], wrist: [162, 146], elbowL: [144, 134], wristL: [162, 146], knee: [172, 142], ankle: [172, 190], kneeL: [172, 142], ankleL: [172, 190] })
      },
      cautionZones: [{ joint: 'ankle', label: 'Pausa abajo para sóleo' }],
      angleGuides: [{ type: 'line', from: [172, 190], to: [172, 206], text: 'Recorrido completo' }],
      howTo: [
        'Desciende lento hasta sentir estiramiento en el sóleo y pausa 1 segundo.',
        'Eleva los talones al máximo sin rebotar.'
      ],
      cautions: [
        'Mantén el apoyo constante sobre la base de los dedos.'
      ]
    },
    dead_bug: {
      apparatus: 'mat',
      tempo: { ecc: 2.0, pause: 0.4, con: 1.4 },
      keyframes: {
        start: pose({ head: [96, 196], neck: [108, 198], shoulder: [120, 200], hip: [168, 202], elbow: [122, 174], wrist: [122, 148], elbowL: [128, 174], wristL: [128, 148], knee: [170, 168], ankle: [204, 168], kneeL: [174, 168], ankleL: [208, 168] }),
        end: pose({ head: [96, 196], neck: [108, 198], shoulder: [120, 200], hip: [168, 202], elbow: [92, 194], wrist: [66, 194], elbowL: [128, 174], wristL: [128, 148], knee: [204, 192], ankle: [236, 192], kneeL: [174, 168], ankleL: [208, 168] })
      },
      cautionZones: [{ joint: 'hip', label: 'Lumbar pegado al suelo' }],
      angleGuides: [{ type: 'line', from: [120, 200], to: [168, 202], text: 'Cero hueco lumbar' }],
      howTo: [
        'Presiona la zona lumbar contra la colchoneta y extiende brazo y pierna contrarios.',
        'Exhala al alargar y regresa sin perder tensión abdominal.'
      ],
      cautions: [
        'Si la espalda baja se despega del suelo, no bajes tanto la pierna.'
      ]
    }
  };

  function cloneAnim(key) {
    return JSON.parse(JSON.stringify(ANIMATION_PRESETS[key]));
  }

  var INITIAL_ROUTINE = {
    version: 1,
    programName: 'Torso / Pierna 4 Días · Intermedio Temprano (4 meses)',
    targetMinutes: 60,
    days: [
      {
        id: 'day1',
        shortLabel: 'Día 1',
        title: 'Tren Superior A — Empuje & Tirón Horizontal',
        focus: 'Pecho, Espalda, Hombro lateral y Bíceps',
        estimatedMinutes: 58,
        warmup: [
          { id: 'w_d1_1', name: 'Dislocaciones de hombro con banda', sets: 2, reps: '12', restSec: 30, muscleGroup: 'movilidad', animKey: 'band_dislocation', animSpec: cloneAnim('band_dislocation') },
          { id: 'w_d1_2', name: 'Rotaciones torácicas en cuadrupedia', sets: 2, reps: '8/lado', restSec: 30, muscleGroup: 'movilidad', animKey: 'thoracic_rotation', animSpec: cloneAnim('thoracic_rotation') },
          { id: 'w_d1_3', name: 'Band pull-aparts', sets: 2, reps: '15', restSec: 30, muscleGroup: 'movilidad', animKey: 'band_pull_apart', animSpec: cloneAnim('band_pull_apart') }
        ],
        exercises: [
          { id: 'd1_bench', name: 'Press de Banca Plano con Barra', muscleGroup: 'Pecho', sets: 4, repRange: '6-8', restSec: 120, targetRpe: 8, suggestedWeight: null, animKey: 'bench_press', animSpec: cloneAnim('bench_press') },
          { id: 'd1_row', name: 'Remo con Mancuerna en Banco', muscleGroup: 'Espalda', sets: 3, repRange: '8-10', restSec: 90, targetRpe: 8, suggestedWeight: null, animKey: 'db_row', animSpec: cloneAnim('db_row') },
          { id: 'd1_incline', name: 'Press Inclinado con Mancuernas 30°', muscleGroup: 'Pecho', sets: 3, repRange: '8-12', restSec: 90, targetRpe: 8, suggestedWeight: null, animKey: 'incline_db_press', animSpec: cloneAnim('incline_db_press') },
          { id: 'd1_pulldown', name: 'Jalón al Pecho en Polea Prono', muscleGroup: 'Espalda', sets: 3, repRange: '8-12', restSec: 90, targetRpe: 8, suggestedWeight: null, animKey: 'lat_pulldown', animSpec: cloneAnim('lat_pulldown') },
          { id: 'd1_lateral', name: 'Elevaciones Laterales con Mancuernas', muscleGroup: 'Hombros', sets: 3, repRange: '12-15', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'lateral_raise', animSpec: cloneAnim('lateral_raise') },
          { id: 'd1_biceps', name: 'Curl de Bíceps con Mancuernas de Pie', muscleGroup: 'Bíceps', sets: 3, repRange: '10-12', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'biceps_curl', animSpec: cloneAnim('biceps_curl') }
        ]
      },
      {
        id: 'day2',
        shortLabel: 'Día 2',
        title: 'Tren Inferior A — Cuádriceps & Core',
        focus: 'Cuádriceps, Isquios, Gemelos y Core anti-extensión',
        estimatedMinutes: 60,
        warmup: [
          { id: 'w_d2_1', name: 'Movilidad dinámica de tobillo', sets: 2, reps: '10/lado', restSec: 30, muscleGroup: 'movilidad', animKey: 'ankle_mobility', animSpec: cloneAnim('ankle_mobility') },
          { id: 'w_d2_2', name: 'Puente de glúteo corporal', sets: 2, reps: '12', restSec: 30, muscleGroup: 'activación', animKey: 'glute_bridge', animSpec: cloneAnim('glute_bridge') },
          { id: 'w_d2_3', name: 'Sentadilla al aire con pausa', sets: 2, reps: '10', restSec: 30, muscleGroup: 'potenciación', animKey: 'air_squat_pause', animSpec: cloneAnim('air_squat_pause') }
        ],
        exercises: [
          { id: 'd2_squat', name: 'Sentadilla Trasera con Barra', muscleGroup: 'Cuádriceps', sets: 4, repRange: '6-8', restSec: 120, targetRpe: 8, suggestedWeight: null, animKey: 'squat', animSpec: cloneAnim('squat') },
          { id: 'd2_press', name: 'Prensa de Piernas 45°', muscleGroup: 'Cuádriceps', sets: 3, repRange: '10-12', restSec: 90, targetRpe: 8.5, suggestedWeight: null, animKey: 'leg_press', animSpec: cloneAnim('leg_press') },
          { id: 'd2_legcurl', name: 'Curl Femoral Acostado en Máquina', muscleGroup: 'Isquiotibiales', sets: 3, repRange: '10-12', restSec: 75, targetRpe: 8.5, suggestedWeight: null, animKey: 'lying_leg_curl', animSpec: cloneAnim('lying_leg_curl') },
          { id: 'd2_lunge', name: 'Zancadas con Mancuernas', muscleGroup: 'Glúteos', sets: 3, repRange: '10-12', restSec: 75, targetRpe: 8, suggestedWeight: null, animKey: 'lunge', animSpec: cloneAnim('lunge') },
          { id: 'd2_calf', name: 'Elevación de Talones de Pie', muscleGroup: 'Gemelos', sets: 3, repRange: '12-15', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'standing_calf_raise', animSpec: cloneAnim('standing_calf_raise') },
          { id: 'd2_plank', name: 'Plancha Abdominal (segundos en reps)', muscleGroup: 'Core', sets: 3, repRange: '45-60', restSec: 60, targetRpe: 8, suggestedWeight: null, animKey: 'plank', animSpec: cloneAnim('plank') }
        ]
      },
      {
        id: 'day3',
        shortLabel: 'Día 3',
        title: 'Tren Superior B — Vertical & Brazos',
        focus: 'Hombros, Espalda media, Pecho y Brazos',
        estimatedMinutes: 58,
        warmup: [
          { id: 'w_d3_1', name: 'Rotación externa de hombro con banda', sets: 2, reps: '12/lado', restSec: 30, muscleGroup: 'activación', animKey: 'band_ext_rotation', animSpec: cloneAnim('band_ext_rotation') },
          { id: 'w_d3_2', name: 'Gato-Camello torácico', sets: 2, reps: '10', restSec: 30, muscleGroup: 'movilidad', animKey: 'cat_camel', animSpec: cloneAnim('cat_camel') },
          { id: 'w_d3_3', name: 'Flexiones escapulares', sets: 2, reps: '12', restSec: 30, muscleGroup: 'activación', animKey: 'scapular_pushup', animSpec: cloneAnim('scapular_pushup') }
        ],
        exercises: [
          { id: 'd3_ohp', name: 'Press Militar Sentado con Mancuernas', muscleGroup: 'Hombros', sets: 4, repRange: '8-10', restSec: 105, targetRpe: 8, suggestedWeight: null, animKey: 'overhead_db_press', animSpec: cloneAnim('overhead_db_press') },
          { id: 'd3_cablerow', name: 'Remo en Polea Baja Agarre Neutro', muscleGroup: 'Espalda', sets: 3, repRange: '8-12', restSec: 90, targetRpe: 8, suggestedWeight: null, animKey: 'seated_cable_row', animSpec: cloneAnim('seated_cable_row') },
          { id: 'd3_fly', name: 'Aperturas en Polea / Pec Deck', muscleGroup: 'Pecho', sets: 3, repRange: '10-15', restSec: 75, targetRpe: 8.5, suggestedWeight: null, animKey: 'cable_fly', animSpec: cloneAnim('cable_fly') },
          { id: 'd3_facepull', name: 'Face Pull en Polea con Cuerda', muscleGroup: 'Hombros', sets: 3, repRange: '12-15', restSec: 60, targetRpe: 8, suggestedWeight: null, animKey: 'face_pull', animSpec: cloneAnim('face_pull') },
          { id: 'd3_triceps', name: 'Extensión de Tríceps en Polea (Codos al Costado)', muscleGroup: 'Tríceps', sets: 3, repRange: '10-12', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'triceps_pushdown', animSpec: cloneAnim('triceps_pushdown') },
          { id: 'd3_hammer', name: 'Curl Martillo con Mancuernas', muscleGroup: 'Bíceps', sets: 3, repRange: '10-12', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'hammer_curl', animSpec: cloneAnim('hammer_curl') }
        ]
      },
      {
        id: 'day4',
        shortLabel: 'Día 4',
        title: 'Tren Inferior B — Cadena Posterior & Glúteos',
        focus: 'Isquiotibiales, Glúteos, Cuádriceps unilateral y Core',
        estimatedMinutes: 60,
        warmup: [
          { id: 'w_d4_1', name: 'Bisagra de cadera con bastón', sets: 2, reps: '12', restSec: 30, muscleGroup: 'técnica', animKey: 'hip_hinge_dowel', animSpec: cloneAnim('hip_hinge_dowel') },
          { id: 'w_d4_2', name: 'World\'s Greatest Stretch', sets: 2, reps: '6/lado', restSec: 30, muscleGroup: 'movilidad', animKey: 'worlds_greatest_stretch', animSpec: cloneAnim('worlds_greatest_stretch') },
          { id: 'w_d4_3', name: 'Bird-Dog controlado', sets: 2, reps: '8/lado', restSec: 30, muscleGroup: 'activación', animKey: 'bird_dog', animSpec: cloneAnim('bird_dog') }
        ],
        exercises: [
          { id: 'd4_rdl', name: 'Peso Muerto Rumano (RDL) con Barra', muscleGroup: 'Isquiotibiales', sets: 4, repRange: '8-10', restSec: 120, targetRpe: 8, suggestedWeight: null, animKey: 'rdl', animSpec: cloneAnim('rdl') },
          { id: 'd4_hipthrust', name: 'Hip Thrust con Barra o Máquina', muscleGroup: 'Glúteos', sets: 3, repRange: '8-12', restSec: 90, targetRpe: 8.5, suggestedWeight: null, animKey: 'hip_thrust', animSpec: cloneAnim('hip_thrust') },
          { id: 'd4_bulgarian', name: 'Sentadilla Búlgara con Mancuernas', muscleGroup: 'Cuádriceps', sets: 3, repRange: '8-10', restSec: 90, targetRpe: 8.5, suggestedWeight: null, animKey: 'bulgarian_split_squat', animSpec: cloneAnim('bulgarian_split_squat') },
          { id: 'd4_legext', name: 'Extensión de Cuádriceps en Máquina', muscleGroup: 'Cuádriceps', sets: 3, repRange: '12-15', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'leg_extension', animSpec: cloneAnim('leg_extension') },
          { id: 'd4_calf_seated', name: 'Elevación de Talones Sentado', muscleGroup: 'Gemelos', sets: 3, repRange: '12-15', restSec: 60, targetRpe: 8.5, suggestedWeight: null, animKey: 'seated_calf_raise', animSpec: cloneAnim('seated_calf_raise') },
          { id: 'd4_deadbug', name: 'Dead Bug Controlado', muscleGroup: 'Core', sets: 3, repRange: '10-12', restSec: 60, targetRpe: 8, suggestedWeight: null, animKey: 'dead_bug', animSpec: cloneAnim('dead_bug') }
        ]
      }
    ]
  };

  var ALTERNATIVE_EXERCISES = {
    seated_leg_curl: {
      name: 'Curl Femoral Sentado en Máquina',
      muscleGroup: 'Isquiotibiales',
      sets: 3,
      repRange: '10-12',
      restSec: 75,
      targetRpe: 8.5,
      animKey: 'seated_leg_curl',
      animSpec: cloneAnim('seated_leg_curl')
    },
    triceps_overhead: {
      name: 'Extensión de Tríceps Sobre la Cabeza en Polea',
      muscleGroup: 'Tríceps',
      sets: 3,
      repRange: '10-12',
      restSec: 60,
      targetRpe: 8.5,
      animKey: 'triceps_overhead',
      animSpec: cloneAnim('triceps_overhead')
    },
    incline_curl: {
      name: 'Curl de Bíceps Inclinado con Mancuernas 45°',
      muscleGroup: 'Bíceps',
      sets: 3,
      repRange: '10-12',
      restSec: 60,
      targetRpe: 8.5,
      animKey: 'incline_curl',
      animSpec: cloneAnim('incline_curl')
    }
  };

  var BASE_KNOWLEDGE_DOCS = [
    {
      id: 'base_manual_4m',
      title: 'Manual Base — Programación Torso/Pierna 4 Días (4 meses de experiencia)',
      author: 'Equipo GymTrack',
      year: '2026',
      category: 'manual',
      fileName: 'manual_base_4meses.md',
      mimeType: 'text/markdown',
      fileSize: 980,
      extractedText: 'Un usuario con 4 meses de entrenamiento se beneficia de un esquema Torso/Pierna de 4 días (~60 min por sesión). Esto distribuye 10 a 14 series semanales por grupo muscular grande con frecuencia 2. Mantener un RPE de 8 (2 repeticiones en reserva) permite consolidar técnica y progresar sin fatiga excesiva.',
      notes: 'Documento base inicial del programa.',
      updatedAt: '2026-12-14T12:00:00Z'
    },
    {
      id: 'base_ramp_warmup',
      title: 'Protocolo RAMP de Calentamiento (~8-10 minutos)',
      author: 'Jeffreys / McGowan',
      year: '2015',
      category: 'calentamiento',
      fileName: 'protocolo_ramp.txt',
      mimeType: 'text/plain',
      fileSize: 740,
      extractedText: 'El calentamiento RAMP (Raise, Activate, Mobilize, Potentiate) eleva la temperatura tisular, activa musculatura estabilizadora (manguito rotador, glúteos, core profundo) y moviliza de forma dinámica las articulaciones clave antes de cargar barras. Evitar estiramientos estáticos largos previos a fuerza máxima.',
      notes: 'Base del bloque de calentamiento diario.',
      updatedAt: '2026-12-14T12:00:00Z'
    },
    {
      id: 'base_microcargas',
      title: 'Guía de Registro de Microcargas Decimales y Doble Progresión',
      author: 'GymTrack Metodología',
      year: '2026',
      category: 'autoregulacion',
      fileName: 'guia_microcargas.txt',
      mimeType: 'text/plain',
      fileSize: 680,
      extractedText: 'Registrar pesos exactos con decimales (ej. 12.5 kg, 7.25 kg, 42.5 kg) permite aplicar microcargas de 1.25 kg o 2.5 kg cuando se alcanza el techo del rango de repeticiones con RPE <= 8.5. Si el RPE sube a 9.5 o bajan las repeticiones bajo el mínimo, conviene ajustar la carga a la baja.',
      notes: 'Base para seguimiento decimal y progresión.',
      updatedAt: '2026-12-14T12:00:00Z'
    },
    {
      id: 'base_sci_maeo_2021_2023',
      title: 'Maeo et al. (2021/2023) — Hipertrofia en Longitud Muscular Larga (Isquiotibiales y Tríceps)',
      author: 'Maeo et al.',
      year: '2023',
      category: 'hipertrofia',
      fileName: 'Maeo_2021_2023_Hipertrofia_Longitud_Larga.pdf',
      mimeType: 'application/pdf',
      fileSize: 1274,
      extractedText: 'Maeo et al. (2021) - Seated vs Prone Leg Curl (Long Muscle Length): Seated leg curl flexes the hip to 90 degrees, placing hamstrings at longer muscle length. Result: 1.5x greater hamstring hypertrophy compared to lying prone leg curl. Recommendation: Swap Curl Femoral Acostado to Curl Femoral Sentado en Maquina. Maeo et al. (2023) - Overhead vs Neutral Triceps Extension: Overhead cable triceps extension stretches the biarticular triceps long head. Result: ~40 to 50 percent greater triceps growth despite slightly lower absolute load. Recommendation: Swap Extension de Triceps en Polea to Extension Sobre la Cabeza.',
      notes: 'Evidencia científica precargada sobre estiramiento bajo tensión.',
      updatedAt: '2026-12-14T18:00:00Z'
    },
    {
      id: 'base_sci_kubo_2019',
      title: 'Kubo et al. (2019) — Sentadilla Profunda vs Media Sentadilla y Pausa en Hip Thrust',
      author: 'Kubo et al.',
      year: '2019',
      category: 'biomecanica',
      fileName: 'Kubo_2019_Sentadilla_Profunda_y_ROM.md',
      mimeType: 'text/markdown',
      fileSize: 1180,
      extractedText: 'Kubo et al. (2019): La sentadilla profunda (full squat, rompiendo el paralelo) produjo hipertrofia significativamente mayor en glúteo mayor (+6.2% vs +2.2%), aductores (+6.2% vs +2.7%) y vastos del cuádriceps frente a media sentadilla. Descender en 3.0 segundos controlados con bracing abdominal 360° protege la zona lumbar. Recomendación adicional para Hip Thrust: realizar pausa isométrica de 1 segundo arriba con tempo excéntrico lento.',
      notes: 'Evidencia científica precargada sobre ROM profundo en tren inferior.',
      updatedAt: '2026-12-14T18:00:00Z'
    },
    {
      id: 'base_sci_helms_2016',
      title: 'Zourdos & Helms et al. (2016) — Autoregulación RPE/RIR, Doble Progresión y Press de Banca 45°',
      author: 'Helms / Zourdos et al.',
      year: '2016',
      category: 'autoregulacion',
      fileName: 'Helms_Zourdos_2016_RPE_DobleProgresion_y_Biomecanica_PressBanca.md',
      mimeType: 'text/markdown',
      fileSize: 1377,
      extractedText: 'Zourdos, Helms et al. (2016): Autoregulación basada en RIR/RPE y doble progresión (RPE 8 = ~2 RIR). Cuando se alcanza el techo del rango de repeticiones con RPE <= 8.5, incrementar carga (+1.25 kg aislados o +2.5 kg compuestos); si RPE >= 9.2 o caen repeticiones, reducir ~10%. Press de Banca a ~45 grados de abducción de codos: evita abrir los codos a 90° para proteger la cápsula anterior del hombro, usando trayectoria en J y excéntrica de 2.5 segundos.',
      notes: 'Evidencia científica precargada sobre autoregulación y salud de hombro.',
      updatedAt: '2026-12-14T18:00:00Z'
    },
    {
      id: 'base_sci_rdl_curl',
      title: 'Biomecánica Aplicada — Peso Muerto Rumano (Lumbar Neutro) y Estabilidad en Curl de Bíceps',
      author: 'Literatura Biomecánica',
      year: '2024',
      category: 'biomecanica',
      fileName: 'Biomecanica_RDL_Columna_Neutra_y_Curl_Biceps.txt',
      mimeType: 'text/plain',
      fileSize: 1164,
      extractedText: 'Peso Muerto Rumano (RDL): mantener rodilla fija en flexión suave (~15-20°), trasladar la pelvis hacia atrás con barra pegada a los muslos y columna lumbar neutra para evitar fuerzas de cizalla discal, con excéntrica de 3.0 segundos. Curl de Bíceps: pico de torque a ~90° de flexión del codo; evitar adelantar el codo o usar balanceo del torso, manteniendo el húmero vertical anclado al costado y excéntrica de 3.0 segundos.',
      notes: 'Evidencia científica precargada sobre bisagra de cadera y estabilidad de codo.',
      updatedAt: '2026-12-14T18:00:00Z'
    }
  ];

  global.GymData = {
    INITIAL_ROUTINE: INITIAL_ROUTINE,
    ALTERNATIVE_EXERCISES: ALTERNATIVE_EXERCISES,
    ANIMATION_PRESETS: ANIMATION_PRESETS,
    BASE_KNOWLEDGE_DOCS: BASE_KNOWLEDGE_DOCS,
    cloneAnim: cloneAnim
  };
})(window);
