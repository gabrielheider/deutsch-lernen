// Die Regel hinter jeder Grammatikübung, kurz und auf Griechisch: „Ποιος είναι ο κανόνας;“ auf der
// Startseite der Übung. Rein, ohne DOM. Schlüssel wie in grammatik.js (EXERCISES).
//
// kurz: ein bis zwei Sätze; tabelle: { kopf, zeilen } (optional); punkte: Merksätze;
// beispiele: deutscher Satz mit Übersetzung.

export const REGELN = {
  faelle: {
    kurz: 'Στα γερμανικά το άρθρο δείχνει τον ρόλο της λέξης στην πρόταση: ποιος κάνει κάτι (ονομαστική), ποιον ή τι (αιτιατική), σε ποιον (δοτική), ποιανού (γενική). Η δοτική δεν υπάρχει στα νέα ελληνικά· συνήθως αντιστοιχεί στο «σε» + αιτιατική ή στο «μου, σου, του».',
    tabelle: {
      kopf: ['', 'αρσενικό', 'θηλυκό', 'ουδέτερο', 'πληθυντικός'],
      zeilen: [
        ['Ονομαστική (wer?)', 'der Mann', 'die Frau', 'das Kind', 'die Kinder'],
        ['Αιτιατική (wen? was?)', 'den Mann', 'die Frau', 'das Kind', 'die Kinder'],
        ['Δοτική (wem?)', 'dem Mann', 'der Frau', 'dem Kind', 'den Kindern'],
        ['Γενική (wessen?)', 'des Mannes', 'der Frau', 'des Kindes', 'der Kinder'],
      ],
    },
    punkte: [
      'Στην αιτιατική αλλάζει μόνο το αρσενικό: der → den. Το θηλυκό, το ουδέτερο και ο πληθυντικός μένουν όπως στην ονομαστική.',
      'Στη δοτική πληθυντικού και το ουσιαστικό παίρνει -n: mit den Kindern, mit den Freunden. Όχι όταν ο πληθυντικός τελειώνει ήδη σε -n ή -s: mit den Frauen, mit den Autos.',
      'Πάντα με δοτική: aus, bei, mit, nach, seit, von, zu. Πάντα με αιτιατική: durch, für, gegen, ohne, um.',
      'Μερικά ρήματα θέλουν δοτική: helfen, danken, gefallen, gehören, antworten. Ich helfe dem Mann (βοηθάω τον άντρα).',
      'Στη γενική το αρσενικό και το ουδέτερο ουσιαστικό παίρνουν -s ή -es: des Mannes, des Kindes.',
      'Μερικά αρσενικά παίρνουν -n ή -en σε όλες τις πτώσεις εκτός από την ονομαστική ενικού: der Mensch → den Menschen, dem Menschen. Το ίδιο: der Junge, der Kollege, der Student.',
    ],
    beispiele: [
      { de: 'Ich gebe dem Kind einen Apfel.', el: 'Δίνω στο παιδί ένα μήλο.' },
      { de: 'Wir fahren mit dem Bus.', el: 'Πηγαίνουμε με το λεωφορείο.' },
      { de: 'Das ist das Auto des Lehrers.', el: 'Αυτό είναι το αυτοκίνητο του δασκάλου.' },
    ],
  },
  adjektive: {
    kurz: 'Το επίθετο πριν από το ουσιαστικό παίρνει κατάληξη. Ποια κατάληξη, εξαρτάται από το τι υπάρχει μπροστά του: der/die/das, ein/kein/mein ή τίποτα. Μετά το ρήμα sein το επίθετο δεν αλλάζει: Der Hund ist groß.',
    tabelle: {
      kopf: ['', 'μετά από der/die/das', 'μετά από ein/kein/mein', 'χωρίς άρθρο'],
      zeilen: [
        ['Ονομαστική αρσενικού', 'der große Hund', 'ein großer Hund', 'großer Hund'],
        ['Ονομαστική θηλυκού', 'die kleine Katze', 'eine kleine Katze', 'kleine Katze'],
        ['Ονομαστική ουδετέρου', 'das neue Auto', 'ein neues Auto', 'neues Auto'],
        ['Αιτιατική αρσενικού', 'den großen Hund', 'einen großen Hund', 'großen Hund'],
        ['Δοτική αρσενικού', 'dem großen Hund', 'einem großen Hund', 'großem Hund'],
        ['Ονομαστική πληθυντικού', 'die großen Hunde', 'keine großen Hunde', 'große Hunde'],
      ],
    },
    punkte: [
      'Βασική ιδέα: κάποια λέξη πρέπει να δείχνει το γένος και την πτώση (-r, -s, -e, -n, -m). Αν το δείχνει ήδη το άρθρο (der, dem), το επίθετο παίρνει μόνο -e ή -en. Αν δεν το δείχνει (ein ή κανένα άρθρο), το δείχνει το επίθετο: ein großer Hund, ein neues Auto.',
      'Μετά από der/die/das η κατάληξη είναι -e μόνο σε πέντε θέσεις: ονομαστική ενικού (der große, die kleine, das neue) και αιτιατική θηλυκού και ουδετέρου (die kleine, das neue). Παντού αλλού: -en.',
      'Στη δοτική και στη γενική, μετά από οποιοδήποτε άρθρο, η κατάληξη είναι πάντα -en: mit dem alten Freund, mit einer guten Freundin.',
      'Στον πληθυντικό μετά από die, keine, meine πάντα -en: die alten Häuser, meine neuen Schuhe.',
      'Η αιτιατική θηλυκού, ουδετέρου και πληθυντικού είναι ίδια με την ονομαστική· αλλάζει μόνο το αρσενικό.',
      'Προσοχή: teuer → ein teures Auto, dunkel → ein dunkles Zimmer (χάνεται ένα -e-)· hoch → ein hoher Berg.',
    ],
    beispiele: [
      { de: 'Ich sehe den großen Hund.', el: 'Βλέπω τον μεγάλο σκύλο.' },
      { de: 'Sie hat ein neues Auto.', el: 'Έχει ένα καινούριο αυτοκίνητο.' },
      { de: 'Ich trinke gern kalten Kaffee.', el: 'Μου αρέσει να πίνω κρύο καφέ.' },
    ],
  },
  begleiter: {
    kurz: 'Εδώ διαλέγεις μαζί το άρθρο ή το κτητικό (ein, kein, mein, dein, sein, ihr, unser, euer) και το επίθετο. Όλες αυτές οι λέξεις κλίνονται όπως το ein, και το επίθετο μετά από αυτές ακολουθεί τη μικτή κλίση.',
    tabelle: {
      kopf: ['', 'αρσενικό', 'θηλυκό', 'ουδέτερο', 'πληθυντικός'],
      zeilen: [
        ['Ονομαστική', 'mein alter Freund', 'meine alte Freundin', 'mein altes Auto', 'meine alten Freunde'],
        ['Αιτιατική', 'meinen alten Freund', 'meine alte Freundin', 'mein altes Auto', 'meine alten Freunde'],
        ['Δοτική', 'meinem alten Freund', 'meiner alten Freundin', 'meinem alten Auto', 'meinen alten Freunden'],
        ['Γενική', 'meines alten Freundes', 'meiner alten Freundin', 'meines alten Autos', 'meiner alten Freunde'],
      ],
    },
    punkte: [
      'Όπου το ein, kein, mein δεν έχει κατάληξη (ονομαστική αρσενικού, ονομαστική και αιτιατική ουδετέρου), το γένος το δείχνει το επίθετο: ein alter Freund, ein altes Auto.',
      'Στην ονομαστική και την αιτιατική θηλυκού το επίθετο τελειώνει σε -e (meine alte Freundin). Στη δοτική, στη γενική, στην αιτιατική αρσενικού και στον πληθυντικό τελειώνει πάντα σε -en.',
      'Το ein δεν έχει πληθυντικό: ein rotes Auto → rote Autos. Το kein και τα κτητικά έχουν: keine roten Autos, meine roten Autos.',
      'sein = δικός του (ο κάτοχος είναι αρσενικό ή ουδέτερο), ihr = δικός της ή δικός τους, Ihr = δικός σας (ευγενικός τύπος). Το κτητικό μπαίνει πριν από το ουσιαστικό και χωρίς άρθρο: mein Freund (ο φίλος μου). Η κατάληξη ακολουθεί το ουσιαστικό: seine Mutter (η μητέρα του), ihr Vater (ο πατέρας της).',
      'Το euer χάνει ένα -e- όταν παίρνει κατάληξη: eure Mutter, eurem Vater.',
    ],
    beispiele: [
      { de: 'Das ist mein neuer Kollege.', el: 'Αυτός είναι ο καινούριος μου συνάδελφος.' },
      { de: 'Sie wohnt bei ihrer alten Tante.', el: 'Μένει στην ηλικιωμένη θεία της.' },
      { de: 'Wir haben keine guten Nachrichten.', el: 'Δεν έχουμε καλά νέα.' },
    ],
  },
  perfekt: {
    kurz: 'Ο Perfekt είναι ο συνηθισμένος παρελθοντικός χρόνος στην ομιλία· στα ελληνικά αντιστοιχεί συνήθως στον αόριστο (πήγα, έφαγα). Σχηματίζεται με το haben ή το sein στη δεύτερη θέση και τη μετοχή (Partizip II) στο τέλος. Τα περισσότερα ρήματα παίρνουν haben.',
    tabelle: {
      kopf: ['Ρήματα', 'Βοηθητικό', 'Παράδειγμα'],
      zeilen: [
        ['Κίνηση από τόπο σε τόπο: gehen, fahren, kommen, fliegen, laufen, fallen, umziehen', 'sein', 'Ich bin nach Hause gegangen.'],
        ['Αλλαγή κατάστασης: aufstehen, einschlafen, aufwachen, werden', 'sein', 'Das Kind ist eingeschlafen.'],
        ['sein, bleiben, passieren', 'sein', 'Wir sind zu Hause geblieben.'],
        ['Όλα τα άλλα: essen, kaufen, sehen, machen, lernen', 'haben', 'Ich habe einen Apfel gegessen.'],
        ['Ρήματα με sich: sich freuen, sich waschen', 'haben', 'Ich habe mich gefreut.'],
      ],
    },
    punkte: [
      'Η μετοχή πηγαίνει στο τέλος της πρότασης: Ich habe gestern einen Film gesehen.',
      'Ομαλά ρήματα: ge- + ρίζα + -t (machen → gemacht, kaufen → gekauft). Ανώμαλα: ge- + ρίζα + -en, συχνά με αλλαγή φωνήεντος (trinken → getrunken, gehen → gegangen).',
      'Χωρίς ge-: ρήματα σε -ieren (studieren → studiert) και ρήματα με be-, ver-, er-, ent-, zer- (besuchen → besucht, verstehen → verstanden).',
      'Στα χωριζόμενα ρήματα το ge- μπαίνει στη μέση: einkaufen → eingekauft, aufstehen → aufgestanden.',
      'Προσοχή: schlafen, wohnen, arbeiten, spielen, tanzen δεν δείχνουν κίνηση προς κάποιον τόπο, άρα haben: Ich habe gut geschlafen. Wir haben getanzt.',
    ],
    beispiele: [
      { de: 'Wir sind gestern ins Kino gegangen.', el: 'Χθες πήγαμε σινεμά.' },
      { de: 'Ich habe einen Kaffee getrunken.', el: 'Ήπια έναν καφέ.' },
      { de: 'Sie ist um sieben Uhr aufgestanden.', el: 'Σηκώθηκε στις εφτά.' },
    ],
  },
  wechsel: {
    kurz: 'Εννέα προθέσεις παίρνουν άλλοτε δοτική και άλλοτε αιτιατική: in, an, auf, über, unter, vor, hinter, neben, zwischen. «Πού;» (wo? – θέση, ο τόπος δεν αλλάζει) → δοτική. «Προς τα πού;» (wohin? – κίνηση προς έναν στόχο) → αιτιατική.',
    tabelle: {
      kopf: ['', 'Wo? → δοτική', 'Wohin? → αιτιατική'],
      zeilen: [
        ['αρσενικό', 'auf dem Tisch', 'auf den Tisch'],
        ['θηλυκό', 'in der Tasche', 'in die Tasche'],
        ['ουδέτερο', 'im Haus (in dem)', 'ins Haus (in das)'],
        ['πληθυντικός', 'unter den Bäumen', 'unter die Bäume'],
      ],
    },
    punkte: [
      'Ζευγάρια ρημάτων: liegen / legen, stehen / stellen, sitzen / setzen. Το πρώτο λέει πού βρίσκεται κάτι (δοτική), το δεύτερο πού το βάζεις (αιτιατική): Das Buch liegt auf dem Tisch. Ich lege das Buch auf den Tisch. Το hängen σημαίνει και τα δύο.',
      'Συντομεύσεις: in dem → im, an dem → am, in das → ins, an das → ans.',
      'Με sein, bleiben, wohnen, arbeiten: δοτική. Με gehen, fahren, kommen, bringen: αιτιατική, όταν αλλάζει ο τόπος. Κίνηση μέσα στον ίδιο χώρο μένει δοτική: Die Kinder spielen im Garten. Ich laufe im Park.',
      'Στα ελληνικά το «σε» λέει και τα δύο (είμαι στο σχολείο, πάω στο σχολείο)· στα γερμανικά τη διαφορά την κάνει η πτώση: Ich bin in der Schule. Ich gehe in die Schule.',
      'Για χρόνο («πότε;») οι in, an, vor παίρνουν δοτική: am Montag, im Sommer, vor einem Jahr.',
    ],
    beispiele: [
      { de: 'Die Katze schläft auf dem Sofa.', el: 'Η γάτα κοιμάται στον καναπέ.' },
      { de: 'Die Katze springt auf das Sofa.', el: 'Η γάτα πηδάει πάνω στον καναπέ.' },
      { de: 'Wir gehen heute ins Kino.', el: 'Σήμερα πάμε σινεμά.' },
    ],
  },
  pronomen: {
    kurz: 'Η προσωπική αντωνυμία αλλάζει ανάλογα με την πτώση, όπως το άρθρο: ich – mich – mir. Αντίθετα με τα ελληνικά, η αντωνυμία-υποκείμενο δεν παραλείπεται (εκτός από την προστακτική): «Πάω σπίτι» = Ich gehe nach Hause.',
    tabelle: {
      kopf: ['', 'Ονομαστική', 'Αιτιατική', 'Δοτική'],
      zeilen: [
        ['εγώ', 'ich', 'mich', 'mir'],
        ['εσύ', 'du', 'dich', 'dir'],
        ['αυτός', 'er', 'ihn', 'ihm'],
        ['αυτή', 'sie', 'sie', 'ihr'],
        ['αυτό', 'es', 'es', 'ihm'],
        ['εμείς', 'wir', 'uns', 'uns'],
        ['εσείς', 'ihr', 'euch', 'euch'],
        ['αυτοί, αυτές, αυτά', 'sie', 'sie', 'ihnen'],
        ['εσείς (ευγενικά)', 'Sie', 'Sie', 'Ihnen'],
      ],
    },
    punkte: [
      'Η αντωνυμία ακολουθεί το γένος της γερμανικής λέξης, όχι της ελληνικής: der Tisch → er, die Sonne → sie, das Mädchen → es.',
      'Δοτική: με helfen, danken, gefallen, gehören, schmecken, antworten και μετά από mit, bei, von, zu. Das gefällt mir (μου αρέσει). Ich helfe dir (σε βοηθάω).',
      'Αιτιατική: με τα περισσότερα ρήματα (sehen, kennen, lieben, anrufen, fragen) και μετά από für, ohne, gegen. Ich rufe dich an (σου τηλεφωνώ).',
      'Ο ευγενικός τύπος Sie, Ihnen γράφεται πάντα με κεφαλαίο, και το ρήμα είναι όπως στο sie του πληθυντικού: Woher kommen Sie? Wie geht es Ihnen?',
      'Δύο αντωνυμίες μαζί: πρώτα η αιτιατική, μετά η δοτική (Ich gebe es dir). Αντωνυμία και ουσιαστικό: πρώτα η αντωνυμία (Ich gebe dir das Buch).',
    ],
    beispiele: [
      { de: 'Das ist Peter. Ich kenne ihn gut.', el: 'Αυτός είναι ο Πέτερ. Τον ξέρω καλά.' },
      { de: 'Kannst du mir bitte helfen?', el: 'Μπορείς να με βοηθήσεις, σε παρακαλώ;' },
      { de: 'Wie geht es euch?', el: 'Τι κάνετε;' },
    ],
  },
  komparativ: {
    kurz: 'Ο συγκριτικός σχηματίζεται με -er, ο υπερθετικός με am …-sten. Δεν χρησιμοποιείς λέξη όπως το «πιο»: «πιο μικρός» = kleiner, ποτέ «mehr klein».',
    tabelle: {
      kopf: ['Θετικός', 'Συγκριτικός', 'Υπερθετικός'],
      zeilen: [
        ['klein', 'kleiner', 'am kleinsten'],
        ['alt', 'älter', 'am ältesten'],
        ['groß', 'größer', 'am größten'],
        ['teuer', 'teurer', 'am teuersten'],
        ['hoch', 'höher', 'am höchsten'],
        ['nah', 'näher', 'am nächsten'],
        ['gut', 'besser', 'am besten'],
        ['viel', 'mehr', 'am meisten'],
        ['gern', 'lieber', 'am liebsten'],
      ],
    },
    punkte: [
      'Ίδιο: so … wie. Διαφορετικό: συγκριτικός + als. Er ist so groß wie ich. Er ist größer als ich.',
      'Πολλά μονοσύλλαβα παίρνουν Umlaut: alt → älter, jung → jünger, kalt → kälter, warm → wärmer, lang → länger, kurz → kürzer, stark → stärker, oft → öfter.',
      'Μετά από -t, -d, -s, -ß, -z, -sch ο υπερθετικός παίρνει -esten: am ältesten, am kältesten, am kürzesten, am heißesten. Εξαιρέσεις: am größten, και επίθετα σε -isch ή -end: am praktischsten, am spannendsten.',
      'Πριν από ουσιαστικό ο συγκριτικός και ο υπερθετικός παίρνουν επιπλέον την κατάληξη του επιθέτου: ein größeres Haus, der beste Freund, die schönste Stadt.',
      'gern – lieber – am liebsten λέει τι σου αρέσει να κάνεις: Ich trinke gern Tee, lieber Kaffee und am liebsten Wasser.',
    ],
    beispiele: [
      { de: 'Mein Bruder ist älter als ich.', el: 'Ο αδερφός μου είναι μεγαλύτερος από μένα.' },
      { de: 'Heute ist es so warm wie gestern.', el: 'Σήμερα κάνει τόση ζέστη όση και χθες.' },
      { de: 'Im Winter sind die Tage am kürzesten.', el: 'Τον χειμώνα οι μέρες είναι οι πιο μικρές.' },
    ],
  },
  konnektoren: {
    kurz: 'Οι σύνδεσμοι ενώνουν προτάσεις. Στα γερμανικά το σημαντικό είναι τι κάνουν με το ρήμα: υπάρχουν τρεις ομάδες, και κάθε ομάδα έχει τη δική της σειρά λέξεων.',
    tabelle: {
      kopf: ['Ομάδα', 'Σύνδεσμοι', 'Πού πάει το ρήμα'],
      zeilen: [
        ['Κύρια πρόταση', 'und, aber, oder, denn, sondern', 'η σειρά δεν αλλάζει: …, denn ich bin müde.'],
        ['Δευτερεύουσα πρόταση', 'weil, dass, wenn, als, ob, obwohl, damit, bevor, nachdem, während, bis, seit', 'ρήμα στο τέλος: …, weil ich müde bin.'],
        ['Επίρρημα', 'deshalb, trotzdem, dann, außerdem', 'ρήμα αμέσως μετά: …, deshalb bleibe ich zu Hause.'],
      ],
    },
    punkte: [
      'weil και denn σημαίνουν και τα δύο «επειδή, γιατί», αλλά η σειρά διαφέρει: Ich esse, weil ich Hunger habe. Ich esse, denn ich habe Hunger.',
      'wenn ή als; Για κάτι που έγινε μία φορά ή σε μια συγκεκριμένη περίοδο του παρελθόντος: als (Als ich klein war, …). Για το παρόν, το μέλλον και για ό,τι επαναλαμβανόταν: wenn (Wenn ich Zeit habe, …).',
      'dass = ότι, πως. ob = «αν» σε πλάγια ερώτηση (Ich weiß nicht, ob er kommt). wenn = «αν» ως προϋπόθεση (Wenn es regnet, bleibe ich zu Hause).',
      'sondern = «αλλά» μετά από άρνηση, όταν διορθώνεις κάτι: nicht heute, sondern morgen. Σε κάθε άλλη περίπτωση: aber.',
      'Το ίδιο νόημα με δύο τρόπους: Ich bleibe zu Hause, weil ich krank bin. = Ich bin krank, deshalb bleibe ich zu Hause. Obwohl es regnet, gehe ich spazieren. = Es regnet, trotzdem gehe ich spazieren.',
      'damit = για να (σκοπός): Ich spreche langsam, damit du mich verstehst.',
      'Η δευτερεύουσα πρόταση (weil, dass, wenn, ob, obwohl …) χωρίζεται πάντα με κόμμα από την κύρια: …, weil ich krank bin. Wenn es regnet, bleibe ich zu Hause.',
    ],
    beispiele: [
      { de: 'Ich bleibe zu Hause, weil ich krank bin.', el: 'Μένω σπίτι επειδή είμαι άρρωστη.' },
      { de: 'Es regnet, trotzdem gehen wir spazieren.', el: 'Βρέχει, παρ’ όλα αυτά πάμε βόλτα.' },
      { de: 'Ich weiß nicht, ob sie heute kommt.', el: 'Δεν ξέρω αν θα έρθει σήμερα.' },
    ],
  },
  verbpraep: {
    kurz: 'Πολλά ρήματα έχουν μια δική τους, σταθερή πρόθεση, που συχνά δεν είναι αυτή που θα περίμενες από τα ελληνικά. Γι’ αυτό μάθαινε το ρήμα πάντα μαζί με την πρόθεση και την πτώση: warten auf + αιτιατική.',
    tabelle: {
      kopf: ['Πρόθεση', 'Ρήματα', 'Παράδειγμα'],
      zeilen: [
        ['auf + αιτιατική', 'warten, sich freuen, antworten, achten, sich vorbereiten, stolz sein', 'Ich warte auf den Bus.'],
        ['an + αιτιατική', 'denken, sich erinnern, sich gewöhnen', 'Ich denke an dich.'],
        ['an + δοτική', 'teilnehmen', 'Sie nimmt am Kurs teil.'],
        ['über + αιτιατική', 'sprechen, sich freuen, sich ärgern, lachen', 'Wir sprechen über den Film.'],
        ['für + αιτιατική', 'sich interessieren, danken, sich entschuldigen', 'Ich interessiere mich für Musik.'],
        ['um + αιτιατική', 'bitten, sich kümmern', 'Er bittet um Hilfe.'],
        ['in + αιτιατική', 'sich verlieben', 'Er hat sich in sie verliebt.'],
        ['mit + δοτική', 'sprechen, anfangen, aufhören, zufrieden sein, fertig sein', 'Ich spreche mit meiner Mutter.'],
        ['von + δοτική', 'träumen, abhängen', 'Sie träumt von einem Haus am Meer.'],
        ['nach + δοτική', 'fragen, suchen (συνήθως όμως: suchen + αιτιατική)', 'Er fragt nach dem Weg.'],
        ['zu + δοτική', 'einladen, gehören (είμαι μέρος μιας ομάδας)', 'Ich lade dich zu meiner Party ein.'],
        ['vor + δοτική', 'Angst haben', 'Ich habe Angst vor Hunden.'],
      ],
    },
    punkte: [
      'Οι für, um και (σε αυτά τα ρήματα) über παίρνουν αιτιατική· οι mit, von, nach, zu πάντα δοτική. Στις auf, an, in, vor την πτώση τη μαθαίνεις μαζί με το ρήμα.',
      'sich freuen auf = περιμένω κάτι με χαρά (θα γίνει). sich freuen über = χαίρομαι για κάτι που υπάρχει ή έγινε. Ich freue mich auf den Urlaub. Ich freue mich über das Geschenk.',
      'sprechen mit = μιλάω με κάποιον, sprechen über = μιλάω για κάτι.',
      'Ερώτηση για πράγμα: wo(r)- + πρόθεση (Worauf wartest du? Woran denkst du?). Για πρόσωπο: πρόθεση + wen ή wem (Auf wen wartest du? Mit wem sprichst du?).',
      'Αντί για ουσιαστικό: για πράγματα da(r)- + πρόθεση (Ich warte darauf.), για πρόσωπα πρόθεση + αντωνυμία (Ich warte auf ihn.).',
      'Συχνά λάθη από τα ελληνικά: «περιμένω το λεωφορείο» δεν έχει πρόθεση, αλλά warten auf· «σκέφτομαι κάποιον» → denken an· «ρωτάω τον δρόμο» → fragen nach.',
    ],
    beispiele: [
      { de: 'Ich warte auf den Bus.', el: 'Περιμένω το λεωφορείο.' },
      { de: 'Wir sprechen über das Wetter.', el: 'Μιλάμε για τον καιρό.' },
      { de: 'Sie kümmert sich um ihre Oma.', el: 'Φροντίζει τη γιαγιά της.' },
    ],
  },
  wortstellung: {
    kurz: 'Στα γερμανικά η θέση του ρήματος είναι σταθερή. Στην κύρια πρόταση (δήλωση ή ερώτηση με ερωτηματική λέξη) το κλιτό ρήμα είναι δεύτερο· στη δευτερεύουσα πηγαίνει στο τέλος. Στα ελληνικά η σειρά είναι πιο ελεύθερη, γι’ αυτό εδώ θέλει προσοχή.',
    tabelle: {
      kopf: ['Θέση 1', 'Θέση 2: ρήμα', 'Μέση', 'Τέλος'],
      zeilen: [
        ['Ich', 'gehe', 'heute ins Kino.', ''],
        ['Heute', 'gehe', 'ich ins Kino.', ''],
        ['Ich', 'habe', 'gestern einen Film', 'gesehen.'],
        ['Ich', 'will', 'heute einen Film', 'sehen.'],
        ['Ich', 'stehe', 'um sieben Uhr', 'auf.'],
        ['Wenn es regnet,', 'bleibe', 'ich zu Hause.', ''],
      ],
    },
    punkte: [
      'Αν η πρόταση αρχίζει με κάτι άλλο (heute, dann, deshalb, im Sommer), το υποκείμενο πηγαίνει μετά το ρήμα: Heute gehe ich ins Kino – όχι «Heute ich gehe».',
      'Η μετοχή, το απαρέμφατο και το πρόθεμα των χωριζόμενων ρημάτων πηγαίνουν στο τέλος της κύριας πρότασης (δες τον πίνακα).',
      'Δευτερεύουσα πρόταση (weil, dass, wenn, ob, obwohl, bevor, als): το κλιτό ρήμα στο τέλος. …, weil ich krank bin. …, dass er morgen kommt. …, weil sie schlecht geschlafen hat.',
      'Αν η δευτερεύουσα είναι πρώτη, μετράει ως θέση 1 και η κύρια αρχίζει με το ρήμα: Wenn es regnet, bleibe ich zu Hause.',
      'Μετά από und, aber, oder, denn, sondern η σειρά δεν αλλάζει: …, aber ich habe keine Zeit.',
      'Πλάγια ερώτηση: η ερωτηματική λέξη μπροστά, το ρήμα στο τέλος. Weißt du, wo der Bahnhof ist? Ich weiß nicht, wann der Zug kommt.',
      'Στην ερώτηση με ναι ή όχι και στην προστακτική το ρήμα είναι πρώτο: Kommst du mit? Komm bitte her!',
    ],
    beispiele: [
      { de: 'Morgen fahren wir nach Griechenland.', el: 'Αύριο πάμε στην Ελλάδα.' },
      { de: 'Ich bleibe zu Hause, weil ich krank bin.', el: 'Μένω σπίτι επειδή είμαι άρρωστη.' },
      { de: 'Am Wochenende habe ich einen Kuchen gebacken.', el: 'Το Σαββατοκύριακο έφτιαξα ένα κέικ.' },
    ],
  },
};
