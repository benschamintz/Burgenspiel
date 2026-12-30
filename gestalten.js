// Magier nach den Blättern des Nutzers: auf grobe Pixel und wenige Töne gebracht. Ohne Eintrag gilt das ältere Bild aus magier.js.
// Zeichen → Farbrampe, Helligkeit, Leuchten. kopf 24 × 32, ruht und wirkt 33 × 52, beide gleich ausgerichtet.
export const TON = { k: ['akzent', 0], d: ['akzent', 0.3], m: ['akzent', 0.5], l: ['akzent', 0.66], b: ['bronze', 0.42], o: ['bronze', 0.7], v: ['herz', 0.6, 1] };
export const GESTALT = {
  sporn: {
    kopf: [
      '.......b........b.......', '.......b........b.......', '.......b........b.......', '......bb........bb......',
      '......ob.........ob.....', '.....bo...mmmm...ob.....', '.....bob.mmlmmm.bob.....', '.....bbommmlmmmmobb.....',
      '......bbomlllmmobb......', '.......bmmkkkkmmb.......', '.......dmmkkkkmmdd......', '......ddmkkkkkkmdd......',
      '......dmkkkkkkkmmd......', '......dmkvvkkvvkmd......', '.....dmmkkkkkkkkddd.....', '.....dmkkkkkkkkkkmd.....',
      '.....dmkkkkkkkkkkmd.....', '.....dkkkkkkkkkkkkd.....', '.....ddkkkkkkkkkkdd.....', '...ddddddkkkkkddddddd...',
      '.kddddddddkkkkddddddddk.', '.kdmmmmddddkkdddddmmmmk.', '.kkmmmmmmmmddmmmmmmmmkk.', '.ddmmmmmmmmmmmmmmmmmmdd.',
      '.dmdkkmmmmmmmmmmmmdddmd.', '.dmddddmmmmmmmmmdddddmdd', 'ddmddmmmddmmmmdddmdddmdd', 'dmmdkmmmmmddddmmmmdkdmmd',
      '.mmdkmmmmmmmmmmmmmdkkmm.', '...kkddmmmmmmmmmmddkk...', '.....ddmmmmmmmmmmmd.....', '........mmmmmmmm........',
    ],
    ruht: [
      '.................................', '.............o......o............', '.............b......b............', '............ob......bo...........',
      '............bo.mmmm.bb...........', '............bolllmmmob...........', '.............bbllmmbb............', '.............mmkkkmmm............',
      '.............mmkkkkmm............', '.............mkvkkvkm............', '............mmkkkkkkmm...........', '............kkkkkkkkmm...........',
      '............kkkkkkkkkm...........', '...........mdddmmmmdddd..........', '.........ddmmdddkkmdddmmk........', '.........dmmmmddkkmmmmmmk........',
      '.........ddmmmmmmmmmmmdkk........', '.........ddkkmmmmmmmddddd........', '.........mddddddmmddddddm........', '........mmdkmmmmmmmmddkdmd.......',
      '........mmmkdmmmmmmmmdkmmd.......', '........lldkdmmlllmmmdkdmm.......', '.......mmmdddmmmmmmmmdkdmmm......', '.......mmmdddmmmmmmmddkdmmm......',
      '......mmmmd.dddmmmdddd.dmmmm.....', '.....llmmdd.ddmmdddddd.ddmmll....', '.....mlmmdd.dddmmmmddd.ddmmlm....', '....mmdmdd..ddddkkdddd..ddmmmm...',
      '....lldddd.ddmdmkkmddd..ddmmll...', '....lllkdd.ddmmmdkmmmdd.ddkmll...', '...mmkmkdd.ddmmkdkmmmdd.ddkmkml..', '...mmkmkdd.dmmmkddkmmdd.ddkdkml..',
      '...mddkkdd.dmmmkddkmmmd.ddkddml..', '......kkd.ddmmmdmddmmmdd.dkd.....', '.......kk.ddmmmdmddmmmdd.dk......', '..........dmmmmdmddmmmmd.........',
      '..........dmmmkdmddmmmmdd........', '.........ddmmmkdmmmdmmmdd........', '.........ddmmmkdmmmdmmmmdd.......', '.........dmmmmddmmmdmmmmdd.......',
      '.........mmmmmdmmlmdkmmmmdd......', '........ddmmmkdmmlmdkmmmmddd.....', '........ddmlmkdmdlmmkkmmmmkkk....', '........dmmlmkdmdllmmkmmmmd.k....',
      '.......ddmmmmkdmmmlmmkllmmdd.....', '.......dddmllkdmmmlmmkklmddd.....', '......dddmmllkdmmmlmmkkllmmd.....', '......ddddmlkkdmmmmmmkkllm.d.....',
      '........ddllkk.mmkmmmm.kll.......', '..........llk..m.kmmmm.kl........', '...........mm......mm..k.........', '....................m............',
    ],
    wirkt: [
      '.................................', '.............o.....o.............', 'ml..........bb.....bb..........lm', 'ml..........b.......b..........lm',
      'dl.l........o..mmm..o........l.ld', 'dmll........bommlmmob........llld', '.mll........bbmllmmbb........lllm', '.lll.........mmkkkmm.........lll.',
      '..ll.........mdkkkdmm........ll..', '..llm.......mmkvkvkmm.......lll..', '..dlml......mmkkkkkmm......mmld..', '..dmmlm.....mkkkkkkkm.....mmmdd..',
      '..dkmmmmmddmmkkkkkkkmddkkmmmmkd..', '..dkkmmmmddmddkkkkkddmmmmmmmkkd..', '..dkkmmmmmmmmddmmmddmmdmmmmmkkk..', '..dkmmmmmmdmmmmmmmmmmmdmmmmmmkk..',
      '..dkmmmmmmdmmmmmmmmmmmdmmmmmmkk..', '..mkdmdmddddddmmmmmddddddmdmmkk..', '..mkddddddkddddmmmddddkddddddkd..', '..mkdddd..kdmmmmmmmmmkk..ddddkd..',
      '..dddd.....kmmmmmmmmmk......dkd..', '...d.......kmmmllmmmdk.......k...', '............mmmmmmmmd............', '...........mmmmmmmmddd...........',
      '............ddmmmdddd............', '............dmmmmdddd............', '............ddmmmmddd............', '...........dddddkddmdd...........',
      '...........dddmkkkmmdd...........', '...........dmdmkdkmmdd...........', '...........dmmmkdkmmmdd..........', '..........ddmmmddkmmmdd..........',
      '..........ddmmmdddmmmmd..........', '..........dmmmmmdddmmmdd.........', '..........dmmmdmdmdmmmmdd........', '.........ddmmmdmdmdmmmmdd........',
      '.........ddmmmdmmmdmmmmddd.......', '.........dmmmmddmmdmmmmmddd......', '.........dmmmmddmmdmmmmmmddd.....', '.........dmmmkddmmddmmmmmddmm....',
      '........ddmmmkmdmmmdkmmmmmdddd...', '........ddmmmkmdmmmdkmmmmmdkkkk..', '........dmmlmkmmmlmmdkmmmmmmk.k..', '.......ddmllkkmmmllmdkkmmmmm.....',
      '.......dddmlkkmmmllmdkkmmmmmm....', '......ddddmmkkmmdmlmmkkmmmddm....', '......ddddlmkkdmdmmmmkkkml..m....', '........ddllkkdmdmllmkkkll.......',
      '........d.llk.dddmmmmm..l........', '..........ll...d.mmmm...l........', '...........ll......mm............', '....................k............',
    ],
  },
};
