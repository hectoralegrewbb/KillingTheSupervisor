import { translate, locale } from '../core/i18n.js';

// Las claves son IDs del catálogo. Los textos de origen siguen siendo el respaldo.
const en = {
  domains: { electrica:'Electrical', mecanica:'Mechanical', fluidos:'Fluids', automatizacion:'Automation', labia:'Paperwork' },
  repairs: {
    ajuste:['FINE TUNING','Tap or press SPACE when the needle reaches the green zone.'],
    bornera:['TERMINALS','Tap a wire, then its matching terminal. Follow the color code.'],
    tester:['MULTIMETER','Measure terminals. Lower voltage means you are closer to the loose terminal.'],
    canerias:['AIR PIPES','Rotate the pipes to connect the compressor to the cylinder.'],
    rearme:['RESET SEQUENCE','Watch the HMI and repeat the sequence on the keypad.'],
    poleas:['PULLEYS','Align both marks at the top. 1 turns both. 2 turns only the right pulley.'],
    caudal:['FLOW RATE','Open or close valves to reach the target flow. Tap a valve or use its number.'],
    masa:['GROUND FAULT','Test A, B and C. Pick the branch matching all three readings.'],
    eje:['SHAFT ALIGNMENT','Raise or lower supports A and B until both centers meet the guide.'],
    aire:['AIR LEAK','Move the probe with the arrows. Press SELLAR at 100%.'],
    entrada:['GHOST INPUT','Compare pulses to REF. Pick the one sensor that differs.'],
    encoder:['ENCODER PHASE','Shift ENC to match REF. Confirm with OK. Each error costs 2 s.'],
    rele:['STUCK RELAY','Read left to right. Which contact stays at 1 after the command drops to 0?'],
    reductora:['GEARBOX','Change the output gear and use INV for direction. Match the target and press OK.'],
    acumulador:['ACCUMULATOR','Demand drains your reserve each step. Add 4 or use the reserve. Stay between 0 and 6.'],
    enclavamiento:['INTERLOCK','Read top to bottom. Pick the first permission whose actual value differs from the request.'],
  },
  actions: {
    reparar:['REPAIR','+20-28 repair'], explicar:['EXPLAIN','20-28 to one'], pedirOt:['WORK ORDER?','2x on bosses'],
    llaveZurda:['LEFT WRENCH','out 3 rounds'], mirada:['THE LOOK','hits all'], candadoLoto:['LOTO LOCK','hands off'],
    mate:['MATE','+35 patience'], cinta:['TAPE','+35 patch'], facturas:['PASTRIES','one leaves'],
    huir:['FLEE','escape'], puentear:['BYPASS','+40-50 patch'], golpecito:['TAP','55%: +45'],
    purgar:['PURGE','+24-30 clean'], alfajor:['TRIPLE ALFAJOR','+30 patience'], cafe:['MACHINE COFFEE','+45 focus'], milanesa:['OLD SANDWICH','16-22 to all'],
    certificado24:['24H SICK NOTE','sure escape'], te:['NURSE’S TEA','+65 patience'], aflojatodo:['PENETRATING OIL','+45 repair'],
    silbato:['PE WHISTLE','all freeze'], porteria:['PARCEL AT GATE','out 4 rounds'], panDulce:['FRUIT CAKE','one leaves'],
    renuncia:['RESIGNATION','45-55, 2x boss'], hongo:['POCKET E-STOP','all freeze'], forzarMarca:['FORCE BIT','stun all'], mandarMail:['SEND EMAIL','out 2 rounds'],
  },
};
const catalogs = { en };

function entry(group, id, original, index) {
  const catalog = catalogs[locale]?.[group];
  if (!catalog || !Object.hasOwn(catalog, id)) return original;
  const translated = index === undefined ? catalog[id] : catalog[id][index];
  return translate({ 'es-AR':original, [locale]:translated });
}

export const domainName = domain => entry('domains',domain.id,domain.label);
export const repairTitle = game => entry('repairs',game.id,game.title,0);
export const repairHelp = game => entry('repairs',game.id,game.instruction,1);
export const actionName = action => entry('actions',action.id,action.label,0);
export const actionHint = action => entry('actions',action.id,action.hint,1);
