export type TransparencySectionSeed = {
  code: string
  name: string
  description: string
  position: number
  legalBasis: string
  notApplicable: boolean
  justification: string | null
}

export const TRANSPARENCY_SECTIONS = [
  {
    code: 'info-entidad',
    name: 'Información de la entidad',
    description: 'Información general, estructura y datos de contacto de la entidad.',
    position: 1,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'normatividad',
    name: 'Normatividad',
    description: 'Normas, proyectos normativos y comentarios.',
    position: 2,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'contratacion',
    name: 'Contratación',
    description: 'Contratos, convenios y documentos contractuales.',
    position: 3,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'planeacion',
    name: 'Planeación, Presupuesto e Informes',
    description: 'Planes, presupuesto, informes y proyectos.',
    position: 4,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'tramites',
    name: 'Trámites',
    description: 'Trámites y procedimientos administrativos.',
    position: 5,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'participa',
    name: 'Participa',
    description: 'Mecanismos de participación y rendición de cuentas.',
    position: 6,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'datos-abiertos',
    name: 'Datos abiertos',
    description: 'Datasets y recursos en formatos abiertos.',
    position: 7,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'grupos-interes',
    name: 'Información específica para grupos de interés',
    description: 'Información dirigida a grupos de interés.',
    position: 8,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'obligacion-reporte',
    name: 'Obligación de reporte de información específica por parte de la entidad',
    description: 'Reportes e información específica de la entidad.',
    position: 9,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: false,
    justification: null,
  },
  {
    code: 'tributaria',
    name: 'Información tributaria en entidades territoriales locales',
    description: 'Información tributaria aplicable a entidades territoriales.',
    position: 10,
    legalBasis: 'Ley 1712 de 2014, artículo 9',
    notApplicable: true,
    justification:
      'La entidad no es un municipio ni un distrito, por lo que esta sección no aplica.',
  },
] as const satisfies readonly TransparencySectionSeed[]
