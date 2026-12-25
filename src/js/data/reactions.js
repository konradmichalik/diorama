/* ---------- REACTIONS und RARES: welche Nachbarschaft welche Entdeckung auslöst, mit Namen und Texten ---------- */
const RARES = [
  {
    type: 'wald',
    key: 'saege',
    gift: true,
    name: 'Sägewerk',
    when: n => n.has.dorf && n.has.wasser,
    how: 'Wald neben Dorf und Wasser',
    hint: 'Wo ein Dorf Holz braucht und das Wasser es fortträgt.',
    text: 'Zwischen Dorf und Wasser wird Holz geschlagen, gestapelt und geflößt. Es riecht nach Harz.'
  },
  {
    type: 'wald',
    key: 'urwald',
    name: 'Urwald',
    when: n => n.cnt.wald >= 4,
    how: 'Wald mit vier Wäldern ringsum',
    hint: 'Tief im Wald, wo ringsum nichts als Wald ist.',
    text: 'Wo der Wald sich selbst überlassen bleibt, wachsen Baumriesen, und am Boden wird es nie ganz hell.'
  },
  {
    type: 'wiese',
    key: 'maibaum',
    name: 'Festwiese',
    when: n => n.cnt.dorf >= 2,
    how: 'Wiese zwischen zwei Dörfern',
    hint: 'Zwischen zwei Dörfern wird gefeiert.',
    text: 'Zwei Dörfer teilen sich eine Wiese und stellen einen Maibaum darauf. Wer ihn bewacht, ist jedes Jahr strittig.'
  },
  {
    type: 'wiese',
    key: 'schafe',
    name: 'Schafweide',
    when: n => n.cnt.wiese >= 3,
    how: 'Wiese mit drei Wiesen ringsum',
    hint: 'Viel Wiese braucht jemanden, der sie kurz hält.',
    text: 'Auf weitem Grasland weidet eine kleine Herde. Eines ist immer das schwarze Schaf.'
  },
  {
    type: 'feld',
    key: 'wein',
    name: 'Weinberg',
    when: n => n.has.berg && n.has.wasser,
    how: 'Feld neben Berg und Wasser',
    hint: 'Am Hang über dem Wasser reift etwas Süßeres als Korn.',
    text: 'Zwischen Berg und Wasser ziehen sich Rebzeilen den Hang hinauf. Die Fässer stehen schon bereit.'
  },
  {
    type: 'feld',
    key: 'speicher',
    gift: true,
    name: 'Kornspeicher',
    when: n => n.cnt.feld >= 3,
    how: 'Feld mit drei Feldern ringsum',
    hint: 'So viel Korn will irgendwo bleiben.',
    text: 'Mitten in den Feldern steht ein runder Speicher. Im Herbst ist er bis unters Dach gefüllt.'
  },
  {
    type: 'dorf',
    key: 'markt',
    gift: true,
    name: 'Marktplatz',
    when: n => n.kinds >= 4,
    how: 'Dorf mit vier verschiedenen Landschaften ringsum',
    hint: 'Wo von überall etwas herkommt, wird gehandelt.',
    text: 'Holz, Korn, Fisch und Stein treffen sich an einem Brunnen. Dienstags ist Markt.'
  },
  {
    type: 'dorf',
    key: 'turm',
    name: 'Leuchtturm',
    when: n => n.cnt.wasser >= 2,
    how: 'Dorf mit Wasser auf zwei Seiten',
    hint: 'Wer von zwei Seiten Wasser sieht, zündet ein Licht an.',
    text: 'Auf der Landzunge steht ein Leuchtturm. Nachts wandert sein Licht über die Insel.'
  },
  {
    type: 'berg',
    key: 'fall',
    name: 'Wasserfall',
    when: n => n.has.wasser && n.has.wald,
    how: 'Berg neben Wasser und Wald',
    hint: 'Zwischen Wald und Wasser findet der Berg einen Weg nach unten.',
    text: 'Vom Gipfel stürzt ein Bach in ein Becken zwischen den Bäumen. Man hört ihn, bevor man ihn sieht.'
  },
  {
    type: 'berg',
    key: 'huette',
    name: 'Berghütte',
    when: n => n.has.dorf && n.has.berg,
    how: 'Berg neben Dorf und Berg',
    hint: 'Im Gebirge, aber nicht weit vom Dorf, raucht ein Schornstein.',
    text: 'Wo das Dorf ans Gebirge reicht, steht eine Hütte am Hang. Die Fahne ist bei jedem Wetter draußen.'
  },
  {
    type: 'wasser',
    key: 'muehle',
    gift: true,
    name: 'Wassermühle',
    when: n => n.has.feld && n.has.dorf,
    how: 'Wasser neben Feld und Dorf',
    hint: 'Das Korn vom Feld, das Dorf hat Hunger, das Wasser hat Kraft.',
    text: 'Zwischen Feld und Dorf dreht sich ein Mühlrad. Es hört auch nachts nicht auf.'
  },
  {
    type: 'wasser',
    key: 'regatta',
    name: 'Regatta',
    when: n => n.cnt.wasser >= 3,
    how: 'Wasser mit drei Wassern ringsum',
    hint: 'Erst auf weitem Wasser lohnt sich ein Segel.',
    text: 'Auf offenem Wasser kreuzen drei Segel um die Bojen. Wer gewinnt, ist nicht überliefert.'
  },
  /* Ketten: diese vier entstehen neben einer anderen Entdeckung. Legt man die Kachel, die jene auslöst, ziehen sie im selben Zug nach. */
  {
    type: 'wald',
    key: 'lager',
    chain: true,
    name: 'Holzfällerlager',
    when: n => n.find.saege,
    how: 'Wald neben einem Sägewerk',
    hint: 'Wo gesägt wird, fällt nebenan jemand die Bäume.',
    text: 'Neben dem Sägewerk stehen Zelte zwischen frischen Stümpfen. Die Stämme liegen schon bereit.'
  },
  {
    type: 'feld',
    key: 'mehl',
    chain: true,
    name: 'Mühlenacker',
    when: n => n.find.muehle,
    how: 'Feld neben einer Wassermühle',
    hint: 'Das Korn hat es nicht weit, wenn sich nebenan ein Rad dreht.',
    text: 'Vom Acker geht es geradewegs zur Mühle. Am Feldrand stehen die Säcke schon in der Reihe.'
  },
  {
    type: 'wiese',
    key: 'bienen',
    chain: true,
    name: 'Bienenwiese',
    when: n => n.find.wiese2,
    how: 'Wiese neben einer Obstwiese',
    hint: 'Wo Obstbäume blühen, summt es eine Wiese weiter.',
    text: 'Neben der Obstwiese stehen bunte Bienenkästen im hohen Gras. Den ganzen Sommer über ist hier Betrieb.'
  },
  {
    type: 'dorf',
    key: 'hafen',
    chain: true,
    name: 'Hafen',
    when: n => n.find.turm,
    how: 'Dorf neben einem Leuchtturm',
    hint: 'Wo ein Licht den Weg weist, legen nebenan die Schiffe an.',
    text: 'Im Schutz des Leuchtturms stapeln sich Kisten und Fässer am Kai. Hier kommt an, was die Insel braucht.'
  }
];
const REACTIONS = [
  {
    type: 'wald',
    near: 'dorf',
    v: 2,
    name: 'Lichtung',
    text: 'Wo ein Dorf an den Wald stößt, schlagen die Leute eine Lichtung mit Feuerstelle. Nachts glimmt sie.'
  },
  { type: 'wald', near: 'wasser', v: 3, name: 'Birkenhain', text: 'Am Wasser stehen helle Birken statt dunkler Tannen.' },
  {
    type: 'wald',
    near: 'wiese',
    v: 1,
    name: 'Mischwald',
    text: 'Zur Wiese hin mischen sich Laubbäume unter die Tannen. Der Wald klingt anders, wenn der Wind hindurchgeht.'
  },
  {
    type: 'wiese',
    near: 'berg',
    v: 3,
    name: 'Steinkreis',
    text: 'Am Fuß der Berge hat jemand Steine im Kreis aufgestellt. Niemand weiß mehr, wer.'
  },
  {
    type: 'wiese',
    near: 'dorf',
    v: 2,
    name: 'Obstwiese',
    text: 'Neben dem Dorf wachsen Apfelbäume in loser Runde. Die Kisten stehen schon bereit.'
  },
  {
    type: 'wiese',
    near: 'feld',
    v: 1,
    name: 'Blumenwiese',
    text: 'Am Feldrand blüht es bunt bis zum Rand, und drei Bienenstöcke brummen leise.'
  },
  {
    type: 'feld',
    near: 'dorf',
    v: 3,
    name: 'Gemüsebeete',
    text: 'Am Dorf wird aus dem Acker ein Garten mit Kohl und Kürbis in schnurgeraden Reihen.'
  },
  { type: 'feld', near: 'wasser', v: 4, name: 'Sonnenblumen', text: 'Am Wasser stehen Sonnenblumen und schauen der Sonne nach.' },
  {
    type: 'feld',
    near: 'wiese',
    v: 2,
    name: 'Lavendelfeld',
    text: 'Neben der Wiese ziehen sich violette Reihen, so weit die Kachel reicht. Man riecht es fast.'
  },
  {
    type: 'dorf',
    near: 'wasser',
    v: 3,
    name: 'Fischerdorf',
    gift: true,
    text: 'Am Wasser bauen die Leute einen Steg, ziehen das Boot an Land und hängen den Fang zum Trocknen auf.'
  },
  { type: 'dorf', near: 'feld', v: 1, name: 'Bauernhof', text: 'Neben dem Feld steht ein Hof mit Scheune, Heu und Koppel.' },
  { type: 'dorf', near: 'wiese', v: 2, name: 'Rundling', text: 'An der Wiese rücken vier Häuser um eine Linde zusammen.' },
  { type: 'berg', near: 'wasser', v: 3, name: 'Bergsee', text: 'Am Wasser sammelt sich zwischen den Gipfeln ein stiller See.' },
  {
    type: 'berg',
    near: 'berg',
    v: 2,
    name: 'Grat',
    text: 'Zwei Berge nebeneinander wachsen zu einem Grat zusammen. Von oben sieht man die ganze Insel.'
  },
  { type: 'berg', near: 'wald', v: 1, name: 'Einzelgipfel', text: 'Über dem Wald erhebt sich ein Berg, der ganz für sich steht.' },
  {
    type: 'wasser',
    near: 'dorf',
    v: 1,
    name: 'Ententeich',
    text: 'Am Dorf wird das Wasser zum Teich. Kaum liegt es still, schnattert es schon am Ufer.'
  },
  {
    type: 'wasser',
    near: 'wald',
    v: 2,
    name: 'Insel im See',
    text: 'Am Wald liegt ein Fleck Land im Wasser, gerade groß genug für eine Tanne.'
  }
];

// besondere Entdeckungen: Jahreszeit oder Nacht
RARES.push(
  {
    special: true,
    type: 'wald',
    key: 'gluehen',
    name: 'Glühwürmchenhain',
    when: n => n.night && n.cnt.wald >= 2,
    how: 'Wald neben zwei Wäldern, bei Nacht',
    hint: 'Tief im Wald beginnt es zu leuchten, sobald die Sonne weg ist.',
    text: 'Nachts steigen zwischen den Stämmen kleine Lichter auf, und die Pilze leuchten zurück.'
  },
  {
    special: true,
    type: 'wiese',
    key: 'bluete',
    name: 'Kirschblüte',
    when: n => n.season === 'spring' && n.has.wald,
    how: 'Wiese neben Wald, im Frühling',
    hint: 'Am Waldrand blüht es nur wenige Wochen im Jahr.',
    text: 'Für ein paar Wochen stehen die Bäume in Rosa, und der Boden darunter gleich mit.'
  },
  {
    special: true,
    type: 'feld',
    key: 'ernte',
    name: 'Erntefest',
    when: n => n.season === 'autumn' && n.has.dorf,
    how: 'Feld neben Dorf, im Herbst',
    hint: 'Im Herbst wird am Dorfrand nicht mehr gesät, sondern gefeiert.',
    text: 'Das Korn ist drin, die Kürbisse liegen bereit, und auf dem Stoppelfeld steht eine lange Tafel.'
  },
  {
    special: true,
    type: 'dorf',
    key: 'laternen',
    name: 'Laternenfest',
    when: n => n.night && n.has.dorf,
    how: 'Dorf neben Dorf, bei Nacht',
    hint: 'Wenn es dunkel wird, hängen Nachbardörfer Lichter zwischen die Häuser.',
    text: 'Zwischen den Häusern hängen bunte Laternen. Die Kinder dürfen heute länger aufbleiben.'
  },
  {
    special: true,
    type: 'berg',
    key: 'warte',
    name: 'Sternwarte',
    when: n => n.night && n.has.wald,
    how: 'Berg neben Wald, bei Nacht',
    hint: 'Wer nachts über die Baumwipfel schaut, will den Himmel sehen.',
    text: 'Über dem Wald steht eine Kuppel mit einem Spalt. Wer hineinschaut, sieht weiter als bis zum Inselrand.'
  },
  {
    special: true,
    type: 'wasser',
    key: 'eis',
    name: 'Eisfischer',
    when: n => n.season === 'winter' && n.has.dorf,
    how: 'Wasser neben Dorf, im Winter',
    hint: 'Wenn das Wasser trägt, holt das Dorf sein Abendessen von unten.',
    text: 'Drei Löcher im Eis, drei Hocker, eine Hütte zum Aufwärmen. Geredet wird wenig.'
  },
  {
    special: true,
    type: 'wasser',
    key: 'bad',
    name: 'Badestelle',
    when: n => n.season === 'summer' && n.has.wiese,
    how: 'Wasser neben Wiese, im Sommer',
    hint: 'An heißen Tagen zieht es alle von der Wiese ins Wasser.',
    text: 'Ein Steg, ein Floß, ein Sonnenschirm. Wer zuerst am Floß ist, hat gewonnen.'
  }
);

// Wüste
RARES.push(
  {
    type: 'wueste',
    key: 'duenen',
    name: 'Dünenmeer',
    when: n => n.cnt.wueste >= 3,
    how: 'Wüste mit drei Wüsten ringsum',
    hint: 'Wo nur noch Sand an Sand grenzt, beginnt er zu wandern.',
    text: 'Ringsum nichts als Sand. Der Wind kämmt ihn jeden Tag neu.'
  },
  {
    type: 'wueste',
    key: 'tempel',
    name: 'Felsentempel',
    when: n => n.has.berg && n.has.dorf,
    how: 'Wüste neben Berg und Dorf',
    hint: 'Zwischen Fels und Dorf hat jemand ein Tor in den Stein geschlagen.',
    text: 'Aus dem roten Fels tritt eine Fassade mit vier Säulen. Was dahinter liegt, weiß im Dorf jeder ein bisschen anders.'
  },
  {
    special: true,
    type: 'wueste',
    key: 'karawane',
    name: 'Nachtkarawane',
    when: n => n.night && n.has.dorf,
    how: 'Wüste neben Dorf, bei Nacht',
    hint: 'Wer durch den Sand zieht, wartet, bis die Sonne weg ist.',
    text: 'Drei Kamele, drei Laternen, ein Zelt für die Rast. Gereist wird, wenn es kühl ist.'
  }
);

// Wüste
REACTIONS.push(
  {
    type: 'wueste',
    near: 'wasser',
    v: 1,
    name: 'Oase',
    text: 'Wo die Wüste ans Wasser reicht, wachsen Palmen um einen Teich. Jemand hat schon sein Zelt aufgeschlagen.'
  },
  {
    type: 'wueste',
    near: 'dorf',
    v: 2,
    name: 'Karawanserei',
    gift: true,
    text: 'Am Rand des Dorfs steht ein ummauerter Hof mit Brunnen. Wer durch den Sand kommt, rastet hier.'
  },
  { type: 'wueste', near: 'berg', v: 3, name: 'Tafelberg', text: 'Am Gebirge bleibt vom Fels ein roter Klotz mit flachem Dach stehen.' },
  {
    type: 'wueste',
    near: 'wiese',
    v: 4,
    name: 'Kakteenhain',
    text: 'Zur Wiese hin reicht das bisschen Wasser für Kakteen. Im Frühjahr tragen sie rosa Blüten.'
  }
);

// Fluss
REACTIONS.push(
  {
    type: 'fluss',
    near: 'dorf',
    v: 1,
    name: 'Brücke',
    text: 'Wo ein Dorf am Fluss liegt, schlagen die Leute einen Steg hinüber. Abends brennt dort eine Laterne.'
  },
  {
    type: 'fluss',
    near: 'wald',
    v: 2,
    name: 'Auwald',
    text: 'Am Waldrand treten Weiden und Erlen bis ans Wasser und stehen mit den Füßen im Nassen.'
  },
  {
    type: 'fluss',
    near: 'wiese',
    v: 3,
    name: 'Flussaue',
    text: 'Neben der Wiese läuft der Fluss breit und flach, und die Blumen wachsen bis ans Ufer.'
  }
);
