// Los 205 ejercicios de la biblioteca, cada uno con su dibujo. Se busca por el
// nombre exacto en español: si algún día se añade un ejercicio y no se le pone
// dibujo, se queda sin él (mejor nada que un dibujo equivocado) y el test avisa.
import { CORE } from './core';
import type { ExAnim } from './kit';
import { LEGS } from './legs';
import { POWER } from './power';
import { PULL } from './pull';
import { PUSH } from './push';

export { peakAt, type ExAnim } from './kit';

const ALL = { ...PULL, ...PUSH, ...LEGS, ...CORE, ...POWER };
export type ExAnimId = keyof typeof ALL;
/** Con las palmas hacia arriba. */
const UNDER = new Set<string>(['chinup', 'curl', 'curlDumbbells', 'cableCurl', 'inclineCurl', 'spiderCurl', 'concentration', 'preacherCurl'] satisfies ExAnimId[]);
/**
 * Desde dónde se mira cada uno, si no vale la cámara de su dibujo: el ángulo
 * que enseña a la vez el músculo que trabaja y el movimiento. La espalda y el
 * glúteo, desde atrás; el pecho, el bíceps y el abdomen, de frente.
 */
const SEEN: [yaw: number, pitch: number, ids: ExAnimId[]][] = [
  [-150, 7, ['pullup', 'widePullup', 'chinup', 'towelPullup', 'assistedPullup', 'pulldown', 'closePulldown', 'onePulldown', 'bandRotation', 'cableRotationOut']],
  [-150, 12, ['shrugBar', 'shrugDumbbells', 'shrugMachine', 'cableRearFly', 'yRaise']],
  [-140, 14, ['row', 'dumbbellRow', 'tBarRow', 'smithRow', 'oneRow', 'chestRow', 'bentFly', 'rearDeck', 'facePull']],
  [-138, 7, ['seatedRow', 'wideRow', 'machineRow', 'ropeClimb', 'hang']],
  [-125, 8, ['cablePullover', 'machinePullover', 'calfRaise', 'carry', 'suitcase']],
  [-140, 5, ['handstand']],
  [-128, 13, ['abductor', 'sumo', 'wrestlerBridge']],
  [126, 14, ['oneArmRow']],
  [-118, 10, ['hyper', 'pushdown', 'ropePushdown', 'onePushdown', 'dipMachine', 'overheadCable', 'benchDips', 'kickback', 'gluteCable', 'nordic', 'seatedCalf', 'rdlDumbbells']],
  [-114, 18, ['lyingCurl']],
  [-112, 8, ['deadlift', 'deadliftRow', 'rdl', 'oneLegRdl', 'lunge', 'lungeBar', 'walkingLunge', 'stepUp', 'bulgarian', 'bulgarianBar', 'bridge', 'cleanPull', 'swing']],
  [-66, 10, ['inclineCurl']],
  [-66, 20, ['legRaise', 'hollow', 'deadBug', 'skullBar', 'skullDumbbells']],
  [-66, 13, ['legPress', 'horizontalPress', 'calfPress', 'birdDog']],
  [-104, 8, ['climbers']],
  [-62, 8, ['squat', 'frontSquat', 'smithSquat', 'hack', 'pistol', 'hinduSquat', 'wallSit', 'legExtension', 'tibialis', 'plank', 'shoulderTap', 'abWheel', 'curlDumbbells', 'clean', 'cleanPress', 'snatch', 'thruster', 'wallBall', 'devilPress',
    'manMaker', 'burpee', 'sprawl', 'boxJump', 'jump', 'broadJump', 'depthJump', 'jumpLunge', 'ballSlam', 'sledgehammer', 'tireFlip']],
  [-62, 15, ['dumbbellPullover', 'situpBall']],
  [-58, 19, ['crunch', 'vUp']],
  [-58, 9, ['machineCrunch', 'cableCrunch']],
  [-52, 10, ['front', 'cableFront', 'bandPunch']],
  [-44, 24, ['bench', 'benchDumbbells', 'smithBench', 'declineBench']],
  [-64, 9, ['cableCurl', 'ropeCurl']],
  [-58, 12, ['cableUprightRow']],
  [-38, 14, ['preacherCurl', 'preacherMachine']],
  [-57, 6, ['hipThrust', 'thrustMachine']],
  [-22, 13, ['closeBench']],
  [-150, 34, ['wipers']],
  [-42, 6, ['pikePushup', 'bearCrawl']],
  [-34, 3, ['declinePushup']],
  [-40, 10, ['chestMachine', 'inclineMachine', 'declineMachine', 'cablePress', 'chestThrow', 'kneeRaise']],
  [-34, 8, ['dips', 'assistedDips', 'pushup', 'diamondPushup', 'plyoPushup', 'clapPushup', 'hinduPushup', 'ohp', 'ohpDumbbells', 'arnold', 'shoulderMachine', 'smithOhp', 'curl', 'hammerCurl', 'spiderCurl', 'hangingRaise']],
  [-34, 20, ['inclineBench', 'inclineDumbbells', 'inclineFly', 'fly']],
  [-30, 16, ['uprightRow']],
  [-40, 6, ['neckBand']],
  [-24, 11, ['lateral', 'cableLateral', 'oneCableLateral', 'machineLateral', 'peckDeck']],
  [42, 7, ['landminePress']],
];
const CAMERA = new Map<string, ExAnim['camera']>(SEEN.flatMap(([yaw, pitch, ids]) => ids.map((id) => [id, { yaw, pitch }] as const)));
export const EXERCISE_ANIMS = Object.fromEntries(Object.entries<ExAnim>(ALL).map(([id, a]) => [id, { ...a, camera: CAMERA.get(id) ?? a.camera, under: UNDER.has(id) }])) as Record<ExAnimId, ExAnim>;

const NAMES: Record<ExAnimId, string | string[]> = {
  // Espalda
  pullup: ['Dominadas', 'Dominadas lastradas', 'Dominadas agarre neutro'], chinup: 'Dominadas supinas', widePullup: 'Dominadas agarre ancho', assistedPullup: 'Dominadas asistidas (máquina)', towelPullup: 'Dominadas en toalla',
  ropeClimb: 'Trepa de cuerda', hang: 'Colgarse de la barra', invertedRow: 'Remo australiano',
  pulldown: ['Jalón al pecho (polea)', 'Jalón al pecho (máquina guiada)', 'Jalón agarre neutro (polea)'], closePulldown: ['Jalón agarre en V (polea)', 'Jalón agarre cerrado (polea)'], onePulldown: 'Jalón unilateral (polea)',
  row: 'Remo con barra', oneArmRow: 'Remo con mancuerna', dumbbellRow: 'Remo con mancuernas a dos manos', tBarRow: 'Remo en punta (T)', chestRow: 'Remo pecho apoyado con mancuernas', smithRow: 'Remo en multipower', deadliftRow: 'Peso muerto con remo',
  seatedRow: 'Remo en polea baja', wideRow: 'Remo en polea agarre ancho', machineRow: ['Remo en máquina', 'Remo pecho apoyado (máquina)'], oneRow: 'Remo unilateral en polea',
  hyper: 'Hiperextensiones', shrugBar: 'Encogimientos con barra', shrugDumbbells: 'Encogimientos con mancuernas', shrugMachine: 'Encogimientos en máquina', facePull: 'Face pull', cablePullover: 'Pull-over en polea', machinePullover: 'Pullover en máquina',
  // Pecho
  bench: 'Press banca con barra', benchDumbbells: 'Press banca con mancuernas', closeBench: 'Press cerrado', smithBench: 'Press de pecho en multipower', inclineBench: 'Press inclinado con barra', inclineDumbbells: 'Press inclinado con mancuernas', declineBench: 'Press declinado con barra',
  fly: 'Aperturas con mancuernas', inclineFly: 'Aperturas inclinadas con mancuernas', cableFly: 'Aperturas en polea', crossDown: 'Cruce de poleas alto-bajo', crossUp: 'Cruce de poleas bajo-alto', peckDeck: 'Contractor (peck deck)', dumbbellPullover: 'Pullover con mancuerna',
  chestMachine: 'Press de pecho en máquina', inclineMachine: 'Press inclinado en máquina', declineMachine: 'Press declinado en máquina', cablePress: 'Press unilateral en polea', dips: 'Fondos en paralelas', assistedDips: 'Fondos asistidos',
  pushup: 'Flexiones', diamondPushup: 'Flexiones diamante', declinePushup: 'Flexiones con pies elevados', plyoPushup: 'Flexión pliométrica', clapPushup: 'Flexiones con palmada', hinduPushup: 'Flexiones hindúes',
  // Hombro
  ohp: 'Press militar con barra', ohpDumbbells: 'Press militar con mancuernas', shoulderMachine: 'Press de hombro en máquina', smithOhp: 'Press de hombro en multipower', arnold: 'Press Arnold', pushPress: 'Push press', landminePress: 'Press landmine',
  lateral: 'Elevaciones laterales con mancuernas', cableLateral: 'Elevaciones laterales en polea', oneCableLateral: 'Elevación lateral unilateral en polea', machineLateral: 'Elevaciones laterales en máquina', front: 'Elevaciones frontales con mancuernas', cableFront: 'Elevaciones frontales en polea',
  bentFly: 'Pájaros con mancuernas', rearDeck: 'Pájaros en máquina (contractor inverso)', cableRearFly: 'Pájaros en polea', yRaise: 'Y-raise', bandRotation: 'Rotación externa con banda', cableRotationOut: 'Rotación externa en polea',
  uprightRow: 'Remo al mentón con barra', cableUprightRow: 'Remo al mentón en polea', pikePushup: 'Flexiones en pica', handstand: 'Flexiones en vertical',
  // Brazo
  curl: ['Curl con barra', 'Curl con barra Z', 'Curl inverso con barra'], curlDumbbells: 'Curl con mancuernas', hammerCurl: 'Curl martillo', ropeCurl: 'Curl martillo en polea con cuerda', concentration: 'Curl concentrado', preacherCurl: 'Curl predicador con barra Z', preacherMachine: 'Curl predicador en máquina',
  cableCurl: 'Curl en polea', inclineCurl: 'Curl inclinado', spiderCurl: 'Curl araña',
  pushdown: ['Extensión de tríceps en polea (barra)', 'Pressdown agarre inverso'], ropePushdown: 'Extensión en polea con cuerda', onePushdown: 'Extensión unilateral en polea', dipMachine: 'Extensión de tríceps en máquina',
  skullBar: 'Press francés con barra Z', skullDumbbells: 'Press francés con mancuernas', overheadCable: 'Extensión sobre la cabeza', overheadOne: 'Extensión unilateral sobre la cabeza', benchDips: 'Fondos en banco', kickback: 'Patada de tríceps',
  // Pierna
  squat: 'Sentadilla con barra', frontSquat: 'Sentadilla frontal', smithSquat: 'Sentadilla en multipower', hack: 'Sentadilla hack (máquina)', goblet: 'Sentadilla goblet', hinduSquat: 'Sentadilla hindú', pistol: 'Sentadilla a una pierna', wallSit: 'Sentadilla isométrica en pared', duckWalk: 'Andar en cuclillas',
  bulgarian: 'Sentadilla búlgara con mancuernas', bulgarianBar: 'Sentadilla búlgara con barra', lunge: 'Zancadas con mancuernas', lungeBar: 'Zancadas con barra', walkingLunge: 'Zancada caminando con peso', stepUp: 'Step-up',
  deadlift: 'Peso muerto', rdl: 'Peso muerto rumano', rdlDumbbells: 'Peso muerto rumano con mancuernas', sumo: 'Peso muerto sumo', oneLegRdl: 'Peso muerto a una pierna', hipThrust: 'Hip thrust con barra', thrustMachine: 'Hip thrust en máquina', bridge: 'Puente de glúteo', gluteCable: 'Patada de glúteo en polea',
  legPress: 'Prensa de piernas', horizontalPress: 'Prensa horizontal', legExtension: 'Extensión de cuádriceps', lyingCurl: 'Curl femoral tumbado', seatedCurl: 'Curl femoral sentado', nordic: 'Curl nórdico',
  calfRaise: 'Gemelos de pie', seatedCalf: 'Gemelos sentado', calfPress: 'Gemelos en prensa', tibialis: 'Tibial anterior', abductor: 'Abductores', adductor: 'Aductores',
  // Abdomen y cuello
  plank: 'Plancha', shoulderTap: 'Plancha con toque de hombro', sidePlank: 'Plancha lateral', hollow: 'Hollow hold', crunch: 'Crunch', situpBall: 'Sit-up con balón medicinal', vUp: 'Abdominales en V', legRaise: 'Elevación de piernas', kneeRaise: 'Elevación de rodillas colgado', hangingRaise: 'Elevación de piernas colgado',
  cableCrunch: 'Crunch en polea', machineCrunch: 'Crunch en máquina', abWheel: 'Rueda abdominal', russianTwist: 'Russian twist', climbers: 'Mountain climbers', wipers: 'Limpiaparabrisas', deadBug: 'Bicho muerto', birdDog: 'Perro-pájaro',
  pallof: 'Pallof press', chop: 'Chop de arriba abajo', lift: 'Lift de abajo arriba', cableTwist: 'Rotación con polea', landmineTwist: 'Rotación en landmine',
  neckIso: 'Isométrico de cuello', neckSide: 'Isométrico lateral de cuello', neckBand: 'Cuello con banda', wrestlerBridge: 'Puente de lucha',
  // Potencia
  clean: 'Cargada de fuerza', cleanPull: 'Tirón de cargada', swing: 'Balanceo con kettlebell', boxJump: 'Salto al cajón', jump: 'Sentadilla con salto', broadJump: 'Salto horizontal', frogJump: 'Saltos de rana', lateralJump: 'Salto lateral', depthJump: 'Salto en profundidad', jumpLunge: 'Zancada con salto',
  ballSlam: 'Golpe de balón medicinal', chestThrow: 'Lanzamiento de balón medicinal', rotationalThrow: 'Lanzamiento rotacional con balón', sledPush: 'Empuje de trineo', sledDrag: 'Arrastre de trineo', sledgehammer: 'Mazo sobre neumático', tireFlip: 'Volteo de neumático', bandPunch: 'Golpeo con banda',
  // Cuerpo entero
  cleanPress: 'Cargada y press', snatch: 'Arrancada', thruster: 'Thruster', manMaker: 'Man maker', wallBall: 'Wall ball', getUp: 'Levantada turca', devilPress: 'Devil press', burpee: 'Burpee', sprawl: 'Sprawl', bearCrawl: 'Oso caminando', shadow: 'Sombra con mancuernas',
  carry: 'Paseo del granjero', suitcase: 'Paseo maleta', ropeWaves: 'Olas alternas con cuerdas', ropeDouble: 'Olas dobles con cuerdas', ropeSlam: 'Latigazo con cuerdas', ropeCircles: 'Círculos con cuerdas',
};

/** Comparten dibujo con otro, pero con el agarre al revés. */
const TURNED = new Map<string, ExAnim>([['curl inverso con barra', { ...EXERCISE_ANIMS.curl, under: false }], ['pressdown agarre inverso', { ...EXERCISE_ANIMS.pushdown, under: true }]]);

const plain = (s: string) => s.trim().toLowerCase();
const BY_NAME = new Map(Object.entries(NAMES).flatMap(([id, names]) => [names].flat().map((n) => [plain(n), id as ExAnimId] as const)));

/** El dibujo de un ejercicio, o null si no lo tiene. */
export function exerciseAnim(nameEs: string): ExAnim | null {
  const key = plain(nameEs), id = BY_NAME.get(key);
  return TURNED.get(key) ?? (id ? EXERCISE_ANIMS[id] : null);
}
