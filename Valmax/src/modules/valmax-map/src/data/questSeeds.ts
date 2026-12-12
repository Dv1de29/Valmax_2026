import type { FestivalTaskDto, MapPin, TaskType } from '../types';

type Seed = [type: TaskType, title: string, description: string, xp: number];

/** Festival quests per official pin id (nibiru_pins.json). Used by the demo backend and as a contract example. */
const QUESTS: Record<string, Seed[]> = {
  A: [
    ['CHECK_IN', 'Check in at Nibiru Arena', 'Scan the Arena gate code to log your first main-stage visit.', 150],
    ['PHOTO', 'Squad photo at the LED wall', 'Snap your crew with the Arena LED wall glowing behind you.', 200],
    ['WATCH_SET', 'Watch a headliner set', 'Stay for a full headliner set in front of the main stage.', 300],
  ],
  B: [
    ['CHECK_IN', 'Check in at Central Stage', 'Scan in at Nibiru Central Stage.', 150],
    ['WATCH_SET', 'Catch a Central Stage set', 'Watch a full set at the Central Stage.', 250],
    ['SOCIAL', 'Start the crowd wave', 'Get your squad to start a crowd wave on the drop.', 150],
  ],
  C: [
    ['CHECK_IN', 'Grab a table at the Berăria', 'Check in at Berăria Nibiru by Ursus.', 100],
    ['TRY_STAND', 'Order a cold Ursus (18+)', 'Try a pint at the Berăria bar.', 150],
    ['PHOTO', 'Cheers photo', 'Clink glasses with your squad and post the shot.', 150],
  ],
  D: [
    ['WATCH_SET', 'Watch a stand-up set', 'Catch a full comedy set at The Fool.', 200],
    ['SOCIAL', 'Survive the crowd work', 'Sit in the front row bench during a set.', 120],
  ],
  E: [
    ['PLAY', 'Trampoline challenge', 'Land 10 bounces in a row at Hype Play.', 200],
    ['PLAY', 'Finish a kart lap', 'Complete one full lap of the neon kart track.', 250],
    ['PHOTO', 'Geodesic dome selfie', 'Take a selfie inside the white geodesic dome.', 120],
  ],
  F: [
    ['PLAY', 'Ride the swing carousel', 'Take a spin on the Parc de Distracții swing ride.', 150],
    ['PLAY', 'Win at the game booths', 'Win any prize at the funfair game booths.', 200],
    ['PHOTO', 'Funfair lights shot', 'Capture the funfair lights at night.', 100],
  ],
  G: [
    ['VISIT', 'Tour the Museum of Planets', 'Walk the full planet trail.', 150],
    ['PHOTO', 'Photo with Saturn', 'Find the ringed planet and snap your squad with it.', 150],
    ['PLAY', 'Planet quiz', 'Name five planets in the park with your squad.', 120],
  ],
  H: [
    ['PLAY', 'Ride the Ferris wheel', 'Take a full turn on Roata Panoramică.', 200],
    ['PHOTO', 'Shot from the top', 'Photograph the festival from the top of the wheel.', 200],
  ],
  I: [
    ['CHECK_IN', 'Check in at the Space Theatre', 'Scan in at Nibiru Space Theatre.', 150],
    ['WATCH_SET', 'Watch a Space Theatre show', 'Stay for a full show under the ring truss.', 200],
  ],
  J: [
    ['PLAY', 'Fly the Lidl zipline', 'Ride Tiroliana Lidl from the tower to the landing.', 300],
    ['PHOTO', 'Launch selfie', 'Selfie on the zipline tower before you jump.', 120],
  ],
  K: [
    ['PLAY', 'Win a match at Aryo Gaming', 'Win one match at the Internet Cafe.', 200],
    ['CHECK_IN', 'Log in at No Name Lounge', 'Check in at the gaming lounge.', 100],
  ],
  L: [
    ['VISIT', 'Explore Expo Reptile', 'Walk through the reptile dome.', 150],
    ['PHOTO', 'Reptile close-up', 'Photograph your favourite (friendly) reptile.', 150],
  ],
  M: [
    ['VISIT', 'Browse the flash sheet', 'Pick a design at Soundwaves Tattoo.', 100],
    ['SOCIAL', 'Festival tattoo', 'Get a temporary festival tattoo.', 150],
  ],
  N: [['VISIT', 'Get festival braids', 'Book braids at Codițe Afro by Nazra.', 150]],
  O: [['PLAY', 'Sink 3 free throws', 'Score three free throws on the BT court.', 150]],
  P: [['PLAY', 'Play a padel rally', 'Play a 10-shot rally on the Lidl padel courts.', 150]],
  Q: [['PLAY', 'Skate three laps', 'Skate three laps on the Energy Games roller rink.', 200]],
  R: [['WATCH_SET', 'Catch a DJ set at Eclipse', 'Dance through a full DJ set at Eclipse Music Spot.', 200]],
  S: [['TRY_STAND', 'Wine tasting (18+)', 'Taste a glass at Domeniile Mitroi.', 150]],
  T: [
    ['WATCH_SET', 'Party on The Bus', 'Join a set on the double-decker bus.', 200],
    ['PHOTO', 'Double-decker photo', 'Snap the bus with its lights on.', 100],
  ],
  V: [['WATCH_SET', 'Live session at Piațeta', 'Catch a live session at Piațeta Nibiru.', 180]],
  '17': [['TRY_STAND', 'Grab a slice at Pizza Mafia', 'Try a slice from Pizza Mafia.', 120]],
  food_N: [['TRY_STAND', 'Try Food Corner Nord', 'Order from any stand numbered 4–13.', 120]],
  food_promenade: [
    ['TRY_STAND', 'Try a new stand on the Promenade', 'Order from a Food Corner stand you have not tried yet.', 150],
    ['SOCIAL', 'Share a dessert', 'Split a dessert with your squad on the Promenade.', 100],
  ],
  food_1_3: [['TRY_STAND', 'Ice cream or waffles', 'Grab something sweet from stands 1–3.', 80]],
  fashion_street: [
    ['VISIT', 'Shop a Fashion Street drop', 'Visit any Fashion Street stand.', 120],
    ['PHOTO', 'Fit check', 'Post your festival fit on Fashion Street.', 120],
  ],
  acces_N: [['CHECK_IN', 'Scan in at Acces Rapid Nord', 'Scan your wristband at the north entrance.', 50]],
  acces_E: [['CHECK_IN', 'Enter through Acces Rapid Est', 'Scan your wristband at the east entrance.', 80]],
  P_M: [['SOCIAL', 'Bump with 3 new friends', 'Connect with three new people at the Bump App booth.', 150]],
  big_top: [['VISIT', 'Find the Big Top', 'Locate the striped circus tent.', 100]],
  epava: [['VISIT', 'Spot the Costinești shipwreck', 'Find the Epava from the beach.', 150]],
  gara: [['CHECK_IN', 'Arrive by train', 'Check in at Gara Costinești.', 100]],
};

const PARTNER_DEFAULT: Seed = ['VISIT', 'Visit the {NAME} booth', 'Scan the partner code at the {NAME} booth.', 60];

export function taskId(pinId: string, index: number): string {
  return `t-${pinId}-${index + 1}`;
}

/** All quests for the given pins, every one starting AVAILABLE. */
export function seedTasks(pins: MapPin[]): FestivalTaskDto[] {
  const out: FestivalTaskDto[] = [];
  for (const pin of pins) {
    const seeds = QUESTS[pin.id] ?? (pin.category === 'PARTENERI' && !pin.id.startsWith('P_W') ? [PARTNER_DEFAULT] : []);
    seeds.forEach(([type, title, description, xp], i) => {
      const name = pin.officialName;
      out.push({
        id: taskId(pin.id, i),
        pinId: pin.id,
        type,
        title: title.replace('{NAME}', name),
        description: description.replace('{NAME}', name),
        xp,
        status: 'AVAILABLE',
      });
    });
  }
  return out;
}
