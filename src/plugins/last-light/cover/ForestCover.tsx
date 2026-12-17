const INK = '#f2f2ee';

/** Hand-drawn forest cover art for /forest. Decorative, so hide it from screen readers where used. */
export function ForestCover() {
  return (
    <svg viewBox="0 0 400 300" className="w-full">
      <defs>
        <radialGradient id="forest-cover-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={INK} stopOpacity={0.35} />
          <stop offset="100%" stopColor={INK} stopOpacity={0} />
        </radialGradient>
      </defs>

      <circle cx={190} cy={245} r={78} fill="url(#forest-cover-glow)" />

      {/* Crooked tree trunks and branches */}
      <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        {/* Trunk 1 (far left) */}
        <path
          d="M46 18 C43 72 51 124 45 182 C41 228 47 262 39 292"
          strokeWidth={2}
        />
        <path
          d="M58 14 C56 68 64 126 59 184 C56 230 62 264 69 292"
          strokeWidth={2}
        />
        <path d="M59 88 C74 74 88 64 106 54" strokeWidth={1.5} />

        {/* Trunk 2 (mid left) */}
        <path
          d="M118 10 C123 64 113 118 119 176 C122 224 115 258 109 288"
          strokeWidth={2}
        />
        <path
          d="M130 12 C134 66 125 120 131 178 C134 226 129 260 137 288"
          strokeWidth={2}
        />
        <path d="M117 112 C98 98 84 90 68 82" strokeWidth={1.4} />
        <path d="M131 74 C148 62 162 56 176 46" strokeWidth={1.3} />

        {/* Trunk 3 (mid right) */}
        <path
          d="M248 16 C244 70 253 124 247 180 C244 226 249 260 242 290"
          strokeWidth={2}
        />
        <path
          d="M260 14 C257 68 265 122 260 178 C257 224 263 258 270 290"
          strokeWidth={2}
        />
        <path d="M247 94 C230 80 216 72 202 64" strokeWidth={1.4} />

        {/* Trunk 4 (right) */}
        <path
          d="M308 12 C313 66 305 120 311 178 C314 226 307 260 301 290"
          strokeWidth={2}
        />
        <path
          d="M320 14 C324 68 317 122 322 180 C325 228 320 262 328 290"
          strokeWidth={2}
        />
        <path d="M321 76 C336 64 348 56 360 48" strokeWidth={1.3} />

        {/* Trunk 5 (far right) */}
        <path
          d="M358 20 C354 74 362 128 357 184 C354 228 359 262 353 292"
          strokeWidth={2}
        />
        <path
          d="M369 18 C366 72 373 126 369 182 C367 226 372 260 378 292"
          strokeWidth={2}
        />
      </g>

      {/* Eyes in the dark */}
      <circle cx={280} cy={148} r={2.5} fill={INK} />
      <circle cx={292} cy={147} r={2.5} fill={INK} />

      {/* Tiny hooded figure with torch */}
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M185 248 C182 254 181 259 180 264 C186 265 194 265 200 264 C199 259 198 254 195 248"
          fill="none"
          strokeWidth={1.6}
        />
        <path
          d="M185 248 C183 245 180 244 179 243 C181 242 183 241 185 240 C187 238 192 238 194 241 C196 244 195 247 194 248 Z"
          fill="none"
          strokeWidth={1.6}
        />
        <path d="M195 251 L202 246 L203 242" fill="none" strokeWidth={1.5} />
        <path
          d="M203 240 C201 237 202 234 203 232 C205 234 206 237 203 240 Z"
          fill={INK}
          strokeWidth={1}
        />
      </g>
    </svg>
  );
}
