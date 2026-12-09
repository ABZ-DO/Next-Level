// Eine Vorlage für die Abschiedsmail: Browser und Kontoserver nutzen dieselben Etappen.
const NL_ENDSPURT_PLACEHOLDER_DESC = 'Hier steht ein Punkt aus der Abschiedsmail. Über den Stift ändern.';
const NL_ENDSPURT_DEFAULT = {
  e1: { title: 'Platzhalter 1', desc: NL_ENDSPURT_PLACEHOLDER_DESC, xp: 50, order: 1 },
  e2: { title: 'Platzhalter 2', desc: NL_ENDSPURT_PLACEHOLDER_DESC, xp: 50, order: 2 },
  e3: { title: 'Platzhalter 3', desc: NL_ENDSPURT_PLACEHOLDER_DESC, xp: 50, order: 3 }
};
const NL_ENDSPURT_FINALE_DEFAULT = {
  feedback: { title: 'Feedback zur Abschlussrunde', desc: 'Du hast die Abschlussrunde verpasst? Wenn du möchtest, gib dein Feedback schriftlich ab. Besonders hilfreich ist dein Freitext: Was lief gut, und was könnte besser werden?', optional: true, xp: 0, order: 1 },
  fussball: { title: 'Beim ZAK-Fußball mitkicken', desc: 'Wenn du Lust hast, tritt der ZAK-WhatsApp-Fußballgruppe aus der Abschiedsmail bei. Freundinnen und Freunde sind willkommen. Wenn genug Leute zusammenkommen, geht’s zum Kicken in die Halle.', optional: true, xp: 0, order: 2 },
  eigentum: { title: 'Persönliche Sachen mitnehmen', desc: 'Nimm deine Deko und alles Eigene aus Sideboards und Garderoben mit, auch eigene Geräte, Kabel und Headset-Dongles aus den Laptops. Was schon zum ZAK gehörte, bleibt da. Pfandflaschen kannst du freiwillig im Postzimmer spenden.', xp: 50, order: 3 },
  schluessel: { title: 'Schlüssel und Transponder prüfen', desc: 'Steck beide Schlüssel zurück in die Schlösser deiner benutzten Garderoben, Sideboards und Rollcontainer. Prüfe Büro- und Spindschlüssel sowie deinen Transponder. Gib am letzten Tag rechtzeitig zurück, was du gegen Unterschrift bekommen hast.', xp: 50, order: 4 },
  zeiterfassung: { title: 'Zeiterfassung abschließen', desc: 'Prüfe alle eingetragenen Zeiten. Kläre nötige Korrekturen mit deinen Ausbildenden, auch bei DU, Urlaub und Gleitzeit.', xp: 50, order: 5 },
  kueche: { title: 'Kühlschrank und Küche räumen', desc: 'Nimm deine Lebensmittel aus dem Kühlschrank und der Küche mit. Wenn du bewusst etwas für andere da lässt, beschrifte es mit „Für alle“ oder „Bedient euch“.', xp: 50, order: 6 },
  arbeitsplatz: { title: 'Arbeitsplatz sauber hinterlassen', desc: 'Wisch Schreibtisch, Maus und Tastatur feucht ab. Frag gern nach Desinfektionstüchern. Leere deinen Papierkorb in die blaue Tonne im Postzimmer und reinige schmutzige Deckel der gelben und blauen Tonnen.', xp: 50, order: 7 },
  uebergabe: { title: 'Offene Fälle und Wissen übergeben', desc: 'Gib offene Fälle und hilfreiches Wissen an die Azubis weiter, die im ZAK bleiben. Halte größere Themen im Modulhandbuch fest.', xp: 50, order: 8 },
  datenzugriff: { title: 'Dateien und Zugriffe aufräumen', desc: 'Verschiebe Arbeitsdokumente vom Desktop in deinen persönlichen Ordner auf T:. Entferne private Dateien (z. B. Gleitzeit oder Beihilfe) von den PCs und räume den Desktop leer. Entziehe anderen die Postfachberechtigungen, die du erteilt hast.', xp: 50, order: 9 }
};

function nlIsEndspurtPlaceholder(id, item) {
  return Object.hasOwn(NL_ENDSPURT_DEFAULT, id) && typeof item?.title === 'string' && typeof item?.desc === 'string' &&
    item.title.trim() === NL_ENDSPURT_DEFAULT[id].title && item.desc.trim() === NL_ENDSPURT_PLACEHOLDER_DESC;
}

function nlEndspurtSource(remote) {
  // Alte Demo-Einträge sind keine gewollte Konfiguration. Eine bewusst von
  // Admins geleerte Liste dagegen bleibt leer.
  if (remote?._configured === true || (remote && Object.entries(remote).some(([id, item]) =>
    /^[a-z0-9]{1,20}$/.test(id) && typeof item?.title === 'string' && item.title.trim() && !nlIsEndspurtPlaceholder(id, item)
  ))) return remote;
  return NL_ENDSPURT_FINALE_DEFAULT;
}

if (typeof module !== 'undefined') {
  module.exports = { nlEndspurtSource, nlIsEndspurtPlaceholder, NL_ENDSPURT_DEFAULT };
}
