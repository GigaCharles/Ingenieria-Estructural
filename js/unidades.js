// Selector global de unidades.
// Cada módulo calcula en su propia unidad base (SI: kN, MPa; o técnico: T, kgf/cm²) y aquí se convierte para mostrar.
// Sistema técnico: T (tonelada fuerza), kgf/cm², m.
const g = 9.80665;            // 1 T = 9.80665 kN
const MPa_kgfcm2 = 10.19716;  // 1 MPa = 10.197 kgf/cm²

// unidad -> { sistema al que pertenece, unidad equivalente en el otro sistema, factor para pasar al otro }
const tabla = {
  'kN': { de: 'SI', otra: 'T', f: 1 / g },
  'kN/m': { de: 'SI', otra: 'T/m', f: 1 / g },
  'kN/m²': { de: 'SI', otra: 'T/m²', f: 1 / g },
  'kN/m³': { de: 'SI', otra: 'T/m³', f: 1 / g },
  'kN·m': { de: 'SI', otra: 'T·m', f: 1 / g },
  'kN·m/m': { de: 'SI', otra: 'T·m/m', f: 1 / g },
  'MPa': { de: 'SI', otra: 'kgf/cm²', f: MPa_kgfcm2 },
  'kPa': { de: 'SI', otra: 'T/m²', f: 1 / g },
  'T': { de: 'tecnico', otra: 'kN', f: g },
  'T/m': { de: 'tecnico', otra: 'kN/m', f: g },
  'T/m²': { de: 'tecnico', otra: 'kN/m²', f: g },
  'T/m³': { de: 'tecnico', otra: 'kN/m³', f: g },
  'T·m': { de: 'tecnico', otra: 'kN·m', f: g },
  'T·m/m': { de: 'tecnico', otra: 'kN·m/m', f: g },
  'kgf/cm²': { de: 'tecnico', otra: 'MPa', f: 1 / MPa_kgfcm2 }
};

// Devuelve { valor, unidad } en el sistema elegido. Unidades sin equivalencia (g, s, m, cm, cm²) no cambian.
export function mostrar(valor, unidad, sistema) {
  const c = tabla[unidad];
  if (!c || c.de === sistema || typeof valor !== 'number') return { valor, unidad };
  return { valor: valor * c.f, unidad: c.otra };
}

// Convierte un valor escrito por el usuario en el sistema elegido a la unidad base del módulo.
export function aSI(valor, unidad, sistema) {
  const c = tabla[unidad];
  if (!c || c.de === sistema) return valor;
  return valor / c.f;
}

export function etiqueta(unidad, sistema) { return mostrar(1, unidad, sistema).unidad; }
