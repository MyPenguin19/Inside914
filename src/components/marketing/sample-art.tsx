/**
 * Fictional ads for the public sample. Each design uses a 200-unit square so
 * the lettering and linework scale together, even in the narrower back slots.
 */
function Landscape() {
  const pine = "M0-96 -5-80 -3-81 -11-67 -5-70 -15-54 -7-57 -18-41 -8-44 -22-27 -9-31 -23-14 -12-17 -26-3 -5-7 -2-7 -2 3 2 3 2-7 22-3 13-12 22-11 9-24 20-21 7-37 18-34 6-51 14-48 6-64 11-63 3-78 6-76Z";
  return <g>
    <path d="M9 9H191V191H9Z M14 14H186V186H14Z" fill="none" stroke="currentColor" strokeWidth="1.2"/>
    <circle cx="124" cy="58" r="18" fill="currentColor"/>
    <g fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M22 98Q62 85 109 108 M22 103Q50 95 95 109 M22 108Q52 101 74 110 M23 113H179 M88 100Q150 76 178 86 M93 104Q136 87 178 91 M104 108Q141 95 178 97 M119 109Q151 101 178 103"/>
    </g>
    <path fill="currentColor" d={pine} transform="translate(60 95) scale(.68)"/>
    <path fill="currentColor" d={pine} transform="translate(87 100) scale(.8)"/>
    <path fill="currentColor" d={pine} transform="translate(146 89) scale(.42)"/>
    <path fill="currentColor" d="M36 48q5-1 8 3 2-6 9-7-6 4-8 10Q41 50 36 48M148 34q3-1 7 2 1-4 8-5-6 3-8 8Z"/>
    <text x="100" y="140" className="art-serif" fontSize="22" fontWeight="650">Pine &amp; Field</text>
    <text x="100" y="159" fontSize="11" letterSpacing="2.4">LANDSCAPING</text>
    <text x="100" y="177" fontSize="8.5" letterSpacing="2">BEDFORD, NY</text>
  </g>;
}

function Bakery() {
  return <g>
    <text x="100" y="25" fontSize="9" letterSpacing="2">BAKED DAILY</text>
    <g transform="translate(11 1) scale(.90) rotate(-9 100 81)" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M61 50Q90 26 123 46L113 88Q94 84 81 93Z M63 54Q53 50 39 67L60 101Q73 99 78 90 M41 71Q25 73 25 91L41 111Q56 111 59 100 M26 92Q9 142 42 110 M123 51Q143 49 155 67L134 98Q122 98 114 88 M152 72Q166 74 170 94L152 109Q143 108 134 98 M168 94Q186 139 152 109"/>
      <g strokeWidth="1.6">
        <path d="M70 55Q79 70 83 84 M78 56l7 18 M86 49Q93 45 104 46 M66 50Q93 33 119 49 M79 84Q90 77 110 83 M113 63l-5 15 M106 71l-3 6 M44 67q6-7 14-8 M47 71l13 21 M57 78l8 13 M61 96l11-5 M32 87l12 14 M31 82q4-5 9-4 M26 112l4-11 M34 104l-4 9 M127 57q16 0 22 11l-14 23 M137 75l-10 15 M124 78l-3 7 M144 98l14-15 M154 97l9-9 M166 104l3 8 M161 108l3 4"/>
      </g>
    </g>
    <text x="97" y="157" className="art-serif" fontStyle="italic" fontSize="51" fontWeight="750">Briar</text>
    <text x="100" y="178" fontSize="13" fontWeight="800" letterSpacing="4">BAKEHOUSE</text>
  </g>;
}

function House() {
  return <g>
    <g fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round">
      <path d="M34 124V82L88 36L135 82V124 M135 82H174L146 50H103 M163 82V124H29 M25 82L88 28L144 82 M128 49V33H140V49 M125 33V28H143V33Z M19 128H182 M33 133H165"/>
      <path d="M47 91h15v20H47z M106 91h15v20h-15z M76 124V91H93V124 M80 56h13v18H80z M145 91h10v20h-10z M42 83h84"/>
      <g strokeWidth="1.25">
        <path d="M54 91v20M47 101h15M113 91v20M106 101h15M86 56v18M80 65h13 M145 101h10 M111 55h39 M117 60h37M122 65h36 M128 70h35 M133 75h34 M66 124v-7h36v7 M67 120h34 M72 115V88h25v27 M45 113h19 M104 113h19 M77 76h19 M43 76h27 M105 76h18 M50 70h22 M101 70h16 M57 64h15 M101 64h10"/>
        <path d="M23 122q-13-2-5-10-5-8 1-9 1-9 7-7l5 9 M24 124v-18l5 8 M166 124q-3-15 6-13 2-12 10-7 4 2 1 7 11 6-2 13"/>
      </g>
    </g>
    <text x="100" y="160" className="art-serif" fontSize="28" fontWeight="650" letterSpacing="-1">Hawthorne</text>
    <text x="100" y="181" fontSize="12" letterSpacing="4">BUILDERS</text>
  </g>;
}

function Pizza() {
  return <g>
    {[0, 185].map(y => <g key={y} transform={`translate(0 ${y})`} fill="currentColor">
      {Array.from({length:10}, (_, i) => <path key={i} transform={`translate(${i * 20})`} d="M0 0h10v7.5H0z M10 7.5h10V15H10z"/>)}
    </g>)}
    <text x="96" y="64" className="art-serif" fontStyle="italic" fontWeight="850" fontSize="47" letterSpacing="-2.5">Rocco’s</text>
    <g stroke="currentColor" strokeWidth="3" fill="none" strokeLinejoin="round" transform="translate(10 14) scale(.90) rotate(13 100 109)">
      <path d="M55 90Q99 60 146 90L98 151Z M55 90Q42 84 59 76Q99 53 144 76Q158 83 146 90"/>
      <path d="M73 84l8 22q2 5 6 0l2-5 M111 134v14q0 5 5 0l2-23M95 125l5 11 M128 85l6 3" strokeWidth="2"/>
      <g fill="currentColor" stroke="none">
        <circle cx="96" cy="94" r="7"/><circle cx="104" cy="117" r="6"/><circle cx="120" cy="99" r="6"/>
        <path d="M76 86l6-2 2 3-7 2z M108 88l4-6 3 2-4 5z M91 109l3-4 3 2-4 5z"/>
      </g>
    </g>
    <path d="M41 107l3 8 9 3-9 3-3 8-3-8-9-3 9-3z M153 101l3 9 9 3-9 3-3 8-3-8-9-3 9-3z" fill="currentColor"/>
    <text x="100" y="173" fontSize="15" fontWeight="900" letterSpacing="5">PIZZERIA</text>
  </g>;
}

function YourAd() {
  return <g>
    <path d="M16 36V16H36M164 16H184V36M184 164V184H164M36 184H16V164" fill="none" stroke="currentColor" strokeWidth="2"/>
    <text x="100" y="96" className="art-serif" fontWeight="590" fontSize="45" letterSpacing="-2.5">Your ad</text>
    <text x="96" y="145" className="art-serif" fontWeight="500" fontSize="53" fontStyle="italic" letterSpacing="-2">here.</text>
  </g>;
}

function Florist() {
  return <g>
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M91 123Q102 94 80 67 M94 123Q108 89 135 81 M90 119Q76 89 49 96 M87 120Q132 125 142 100Q131 105 116 102Q99 105 91 120 M90 119Q124 114 134 106 M91 116Q74 80 37 90Q66 124 91 116L50 96 M82 106l-15 1 M103 113l17-7 M96 94Q120 73 115 53Q95 69 96 94l14-28"/>
      {[{x:72,y:52,r:1},{x:136,y:70,r:.7}].map(({x,y,r}) =>
        <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
          {Array.from({length:12}, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M-3-8Q-12-31 0-34Q12-31 3-8 M0-9v-14"/>)}
          <circle r="8"/><circle r="3" fill="currentColor"/>
        </g>
      )}
      <path d="M124 24v12M118 30h12 M39 70v8M35 74h8 M163 97v10 M158 102h10"/>
    </g>
    <text x="100" y="158" className="art-serif" fontSize="32" fontWeight="450" fontStyle="italic">June &amp; Co.</text>
    <text x="100" y="180" fontSize="10" letterSpacing="3">FLORAL STUDIO</text>
  </g>;
}

function Cycles() {
  return <g>
    <text x="100" y="43" fontSize="25" letterSpacing="-1" fontWeight="900">RIVER ROAD</text>
    <g stroke="currentColor" fill="none" strokeWidth="4" strokeLinejoin="round">
      <circle cx="50" cy="115" r="32"/><circle cx="150" cy="115" r="32"/>
      <path d="M50 115L80 74H130L94 115H50L80 74M94 115L72 61M61 61H84M150 115L124 61H144q9 10-3 13"/>
      <circle cx="94" cy="115" r="7"/>
    </g>
    <text x="100" y="180" fontSize="14" letterSpacing="5">BICYCLES</text>
  </g>;
}

function Coffee() {
  return <g>
    <g stroke="currentColor" fill="none" strokeWidth="4">
      <ellipse cx="92" cy="66" rx="58" ry="14"/>
      <ellipse cx="92" cy="70" rx="45" ry="8" fill="currentColor"/>
      <path d="M34 66Q36 128 92 127Q146 127 150 66M150 71Q175 64 173 82T140 104M29 126Q90 143 163 126 M76 44C94 32 62 29 83 13M98 44C116 32 84 29 105 13"/>
    </g>
    <text x="100" y="168" className="art-serif" fontSize="29" fontWeight="650">First Light</text>
    <text x="100" y="190" fontSize="10" letterSpacing="3">COFFEE ROASTERS</text>
  </g>;
}

const ads = {
  front: [
    [Landscape, "ink"], [Bakery, "wheat"], [House, "mist"],
    [Pizza, "cream"], [YourAd, "red"], [Florist, "ink"],
  ],
  back: [
    [Coffee, "ink"], [Cycles, "mist"],
    [YourAd, "red"], [Landscape, "wheat"],
  ],
} as const;

export function SampleArt({ side, index }: { side: "front" | "back"; index: number }) {
  const [Drawing, paper] = ads[side][index];
  return (
    <svg className={`sample-art art-${paper}`} viewBox="0 0 200 200" aria-hidden="true" textAnchor="middle" fill="currentColor" fontWeight="700">
      <Drawing />
    </svg>
  );
}
