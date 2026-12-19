import type { MapGroup, TrainState } from './MuscleMap';

// El eje de simetría está en x=100. Los dos lados comparten tanto el dibujo
// como el estado de cada grupo. Una región puede incluir varios músculos.
type Region = [MapGroup, string];

const anterior: Region[] = [
  ['shoulders', 'M130 67 C153 62 165 82 162 106 C154 101 147 99 143 90 Q139 75 130 67Z'],
  ['chest', 'M102 80 C102 71 112 69 125 69 Q137 70 144 97 C137 110 117 110 102 104Z'],
  ['triceps', 'M162 108 Q167 120 166 144 L158 135 Q162 120 158 106Z'],
  ['biceps', 'M146 99 C156 101 163 120 154 141 Q151 149 146 139 Q139 119 146 99Z'],
  ['core', 'M102 107 Q114 111 122 110 L121 127 Q112 122 102 124Z M102 126 Q112 124 121 130 L120 144 Q111 141 102 142Z M102 145 Q112 143 120 147 L120 161 L102 161Z M102 164 L120 164 Q118 202 103 212Z'],
  ['core', 'M125 110 Q136 108 142 101 L139 114 L124 124Z M124 127 Q135 122 138 117 L136 128 L123 137Z M123 140 L136 132 L135 142 L122 151Z M123 154 L135 146 L137 177 Q127 194 114 205 Q122 185 123 154Z'],
  ['legs', 'M104 218 Q126 198 139 182 C128 205 119 221 112 258 Q107 245 104 218Z'],
  ['legs', 'M114 263 Q118 223 142 185 C128 228 124 258 123 292 Q113 290 114 263Z'],
  ['legs', 'M144 194 C154 227 144 268 131 284 C124 270 129 225 144 194Z M151 228 Q153 263 137 294 L133 286 Q146 263 151 228Z'],
  ['legs', 'M115 315 C106 339 116 363 119 388 L121 414 Q125 378 122 340Z M133 311 Q146 329 135 373 L130 410 Q126 366 124 345Z'],
];

const posterior: Region[] = [
  ['back', 'M103 44 L110 44 Q112 61 138 66 L119 75 Q111 108 102 122Z'],
  ['shoulders', 'M141 67 Q165 69 163 104 Q148 100 143 89 Q136 77 124 76Z'],
  ['back', 'M120 79 Q134 78 143 98 Q134 113 113 109Z M112 112 Q132 116 142 104 Q139 149 114 181 Q111 154 103 128Z M102 137 Q115 163 110 181 L102 193Z'],
  ['triceps', 'M146 98 C162 106 164 129 156 143 Q144 133 146 98Z M161 106 Q168 118 166 145 L159 140 Q166 127 161 106Z'],
  ['core', 'M134 147 L138 185 Q128 178 117 182Z'],
  ['legs', 'M103 199 C110 181 131 180 140 191 Q153 214 136 235 C119 241 101 232 102 212Z'],
  ['legs', 'M104 231 Q109 235 116 238 Q111 252 114 270 Q106 253 104 231Z M120 239 L134 239 Q132 264 118 296 C112 271 114 250 120 239Z'],
  ['legs', 'M137 238 Q146 228 147 218 Q156 249 135 298 L128 284 Q136 254 137 238Z M125 287 L130 298 L125 315 L120 301Z'],
  ['legs', 'M119 310 C110 322 107 349 117 356 Q129 351 123 327Z M134 308 Q149 328 136 353 Q127 354 127 333Z M116 360 L121 359 L124 412Z M129 359 L136 357 L128 412Z'],
];

const forearm: Region = ['biceps', 'M159 146 Q171 147 178 180 L182 201 L176 203 Q167 179 158 172Z M155 149 Q151 167 167 195 L171 205 L174 204 Q166 178 156 169Z'];
const outline = 'M100 6 Q123 5 120 36 Q125 34 120 46 L116 48 Q112 57 115 59 Q119 62 137 65 Q166 65 165 105 Q170 120 169 145 Q180 165 184 202 L194 219 Q197 231 194 241 L190 242 L186 249 L181 249 L177 246 L179 229 L176 222 L171 231 Q166 235 166 227 L169 212 L160 192 Q151 176 150 151 L142 119 Q135 151 142 179 Q157 228 151 256 L138 300 Q138 308 142 322 Q147 348 137 384 L133 416 L147 439 Q152 447 145 450 L128 450 Q123 447 122 442 L115 437 Q113 434 118 415 L114 377 Q102 338 112 311 L110 282 Q102 258 100 229';

interface FigureProps {
  side: 'front' | 'back';
  status: Record<MapGroup, TrainState>;
  onSelect: (group: MapGroup) => void;
}

export default function BodyFigure({ side, status, onSelect }: FigureProps) {
  const regions = side === 'front' ? anterior : posterior;
  return (
    <svg viewBox="0 0 200 458" aria-hidden="true" focusable="false">
      {[undefined, 'translate(200 0) scale(-1 1)'].map(transform => (
        <g key={transform || 'right'} transform={transform}>
          <path className="rs-anatomy-base" d={outline} />
          <path className="rs-anatomy-detail" d={side === 'front'
            ? 'M99 7 Q122 6 119 38 Q116 52 100 58Z M112 53 L112 59 L104 69Z M115 61 L132 66 L109 67Z M118 296 L133 296 L127 307 L121 307Z'
            : 'M99 7 Q122 6 119 38 L100 42Z M113 54 L137 64 L122 60Z'} />
          {[...regions, forearm].map(([group, d]) => (
            <path key={d} d={d} data-zone={group} data-state={status[group]}
              onClick={() => onSelect(group)} />
          ))}
        </g>
      ))}
    </svg>
  );
}
