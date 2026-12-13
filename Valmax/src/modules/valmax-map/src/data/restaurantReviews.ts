import type { RestaurantSeedReview } from './restaurants';

const H = 60;

export const SEED_REVIEWS: Record<string, RestaurantSeedReview[]> = {
  'smash-burger-lab': [
    { author: 'Andrei P.', rating: 5, minutesAgo: 34 * H, text: 'Cel mai bun burger de la festival! Carnea suculentă, porția mare și cartofii crocanți. E cam scump, dar merită.' },
    { author: 'Ioana M.', rating: 4, minutesAgo: 20 * H, text: 'Gust excelent și porții generoase. Seara am stat 35 de minute la coadă, deci veniți mai devreme.' },
    { author: 'Vlad C.', rating: 3, minutesAgo: 9 * H, text: 'Burgerul e foarte bun, dar 45 de lei pentru un burger e exagerat. Coada seara e imensă.' },
    { author: 'Bianca T.', rating: 5, minutesAgo: 5 * H, text: 'Super gustos, personalul e foarte amabil și glumeț. Prețurile sunt ridicate, dar calitatea e top.' },
    { author: 'Radu S.', rating: 4, minutesAgo: 3 * H, text: 'Porție uriașă, am rămas sătul. Doar că am așteptat mult seara, după concert.' },
    { author: 'Mara D.', rating: 3, minutesAgo: 70, text: 'Prea scump pentru ce primești și coada a durat aproape o oră.' },
  ],
  'pizza-napoletana': [
    { author: 'Cristina V.', rating: 5, minutesAgo: 40 * H, text: 'Aluat pufos și ingrediente proaspete, pizza autentică napoletană. Prețuri corecte pentru calitate.' },
    { author: 'Matei L.', rating: 4, minutesAgo: 26 * H, text: 'Pizza delicioasă, dar am așteptat 25 de minute până a ieșit din cuptor.' },
    { author: 'Sorina B.', rating: 5, minutesAgo: 12 * H, text: 'Băieții de la cuptor sunt super amabili, iar prețurile decente. Margherita e perfectă.' },
    { author: 'Dragoș F.', rating: 3, minutesAgo: 6 * H, text: 'Gustoasă, dar servirea e lentă și porțiile sunt mici pentru preț.' },
    { author: 'Alex G.', rating: 4, minutesAgo: 2 * H, text: 'Atmosferă faină la terasă, pizza bună. Doar că durează mult la comenzi seara.' },
    { author: 'Teo N.', rating: 5, minutesAgo: 30, text: 'Cea mai bună pizza din festival, iar personalul e zâmbitor.' },
  ],
  'street-tacos-grill': [
    { author: 'Irina C.', rating: 5, minutesAgo: 48 * H, text: 'Tacos picanți și foarte gustoși, iar prețul e mic pentru festival.' },
    { author: 'Paul R.', rating: 4, minutesAgo: 22 * H, text: 'Servire rapidă, n-am stat deloc la coadă. Porțiile sunt cam mici, am mai luat o tură.' },
    { author: 'Ana-Maria S.', rating: 5, minutesAgo: 10 * H, text: 'Foarte rapid și ieftin, quesadilla a fost delicioasă.' },
    { author: 'Victor H.', rating: 3, minutesAgo: 4 * H, text: 'Gust bun, dar porția e mică și sosul prea iute pentru mine.' },
    { author: 'Larisa M.', rating: 4, minutesAgo: 50, text: 'Băieții sunt prietenoși și se mișcă repede chiar și seara. Raport calitate-preț foarte bun.' },
  ],
  'neon-ramen-sushi': [
    { author: 'Diana P.', rating: 5, minutesAgo: 60 * H, text: 'Ramen tonkotsu excelent, supa bogată și tăiței proaspeți. Decorul neon e superb.' },
    { author: 'Cosmin T.', rating: 3, minutesAgo: 28 * H, text: 'Calitate foarte bună, dar 62 de lei pe un box de sushi e scump, iar porția e mică.' },
    { author: 'Raluca I.', rating: 4, minutesAgo: 14 * H, text: 'Atmosferă de Tokyo cu muzică chill, sushi proaspăt. Prețurile sunt piperate.' },
    { author: 'Mihai D.', rating: 2, minutesAgo: 7 * H, text: 'Porții mici și scumpe, am plecat flămând. Gustul e ok.' },
    { author: 'Elena V.', rating: 5, minutesAgo: 3 * H, text: 'Servire rapidă și personal politicos. Merită pentru gyoza și vibe-ul neon.' },
  ],
  'gyros-souvlaki': [
    { author: 'Florin B.', rating: 4, minutesAgo: 52 * H, text: 'Porție uriașă și ieftină, gyrosul e sățios. Nimic spectaculos la gust.' },
    { author: 'Georgiana A.', rating: 3, minutesAgo: 30 * H, text: 'Rapid și ieftin, dar gustul e mediu și carnea cam uscată.' },
    { author: 'Sebastian O.', rating: 2, minutesAgo: 18 * H, text: 'Seara se terminase souvlaki de pui, iar vânzătorul a fost cam morocănos.' },
    { author: 'Oana L.', rating: 4, minutesAgo: 8 * H, text: 'Prețuri mici și porții mari, perfect după o noapte de dans. Lipia e bună.' },
    { author: 'Iulian F.', rating: 3, minutesAgo: 2 * H, text: 'Servire rapidă, dar unele preparate se termină devreme și gustul e banal.' },
    { author: 'Corina M.', rating: 4, minutesAgo: 40, text: 'Coadă scurtă și personal ok, gyros decent pentru bani.' },
  ],
  'coffee-waffles': [
    { author: 'Andreea N.', rating: 5, minutesAgo: 70 * H, text: 'Cea mai bună cafea de specialitate de pe litoral, barista e super prietenoasă.' },
    { author: 'Tudor E.', rating: 4, minutesAgo: 36 * H, text: 'Vafa cu Nutella e delicioasă și caldă. Dimineața e coadă lungă la cafea.' },
    { author: 'Ilinca R.', rating: 5, minutesAgo: 16 * H, text: 'Flat white perfect, iar prețurile corecte. Personalul zâmbitor îți face ziua.' },
    { author: 'Bogdan Ș.', rating: 3, minutesAgo: 6 * H, text: 'Cafeaua e bună, dar am așteptat 20 de minute dimineața. Vafa a venit rece.' },
    { author: 'Maria C.', rating: 4, minutesAgo: 60, text: 'Loc chill cu muzică bună, perfect pentru o pauză. Cam scump cold brew-ul.' },
  ],
  'fresh-bowls': [
    { author: 'Alina D.', rating: 5, minutesAgo: 44 * H, text: 'Ingrediente proaspete și bowl-uri colorate, foarte gustoase. Servire rapidă.' },
    { author: 'Robert P.', rating: 3, minutesAgo: 24 * H, text: 'Bun și sănătos, dar 48 de lei pe un poke e scump. Porția e ok.' },
    { author: 'Simona G.', rating: 4, minutesAgo: 11 * H, text: 'Smoothie-ul verde e excelent, personalul amabil. După ora 20 s-a terminat somonul.' },
    { author: 'Lucian M.', rating: 2, minutesAgo: 5 * H, text: 'Seara nu mai aveau nimic din meniu, iar prețurile sunt mari.' },
    { author: 'Carmen T.', rating: 5, minutesAgo: 90, text: 'Gustos, proaspăt și ușor, exact ce trebuie pe căldura asta. Coadă mică.' },
  ],
  'gelato-desserts': [
    { author: 'Ruxandra P.', rating: 5, minutesAgo: 55 * H, text: 'Gelato cremos și intens, cel mai bun desert din festival. Prețuri mici.' },
    { author: 'Daniel V.', rating: 4, minutesAgo: 31 * H, text: 'Fetele de la tejghea sunt foarte amabile și te lasă să guști. Seara e coadă mare.' },
    { author: 'Patricia L.', rating: 5, minutesAgo: 15 * H, text: 'Cannoli proaspăt și ieftin, porție generoasă de gelato.' },
    { author: 'Ionuț B.', rating: 3, minutesAgo: 7 * H, text: 'Desertul e bun, dar după concert am stat 30 de minute la coadă.' },
    { author: 'Elisa M.', rating: 5, minutesAgo: 2 * H, text: 'Atmosferă faină, muzică bună și gelato delicios la un preț corect.' },
  ],
};
