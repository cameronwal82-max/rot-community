export type FactQuestion = {
  prompt: string;
  correct: string;
  wrong: [string, string, string];
  hint: string;
  source: string;
};

export type PublicFact = {
  challengeId: string;
  prompt: string;
  choices: { id: string; label: string }[];
  hint?: string;
};

function fact(
  prompt: string,
  correct: string,
  wrong: [string, string, string],
  hint: string,
  source: string,
): FactQuestion {
  return { prompt, correct, wrong, hint, source };
}

const WIKI = "Verified film record";
const LISTING = "River Oaks listing";

export const PREPARED_FACTS: Record<string, FactQuestion> = {
  "Winter-Wonderland-2046": fact(
    "Who directed 2046?",
    "Wong Kar-wai",
    ["Hou Hsiao-hsien", "Ang Lee", "Edward Yang"],
    "This Hong Kong filmmaker also directed In the Mood for Love.",
    WIKI,
  ),
  TANGLES: fact(
    "Who directed Tangles?",
    "Leah Nelson",
    ["Domee Shi", "Jennifer Lee", "Nora Twomey"],
    "The film is a hand-drawn adaptation of Sarah Leavitt's graphic memoir.",
    WIKI,
  ),
  "Advance-Screening-TANGLES---Presented-by-the-Queer-Movie-Club": fact(
    "Who directed Tangles?",
    "Leah Nelson",
    ["Domee Shi", "Jennifer Lee", "Nora Twomey"],
    "The film is a hand-drawn adaptation of Sarah Leavitt's graphic memoir.",
    WIKI,
  ),
  "ALL-OF-A-SUDDEN": fact(
    "Who directed All of a Sudden?",
    "Ryusuke Hamaguchi",
    ["Hirokazu Kore-eda", "Naomi Kawase", "Kiyoshi Kurosawa"],
    "This is the director's first French-language feature.",
    WIKI,
  ),
  "Phantom-Fest-AMOGHA-NA-Premiere---YOU-ARE-THE-FILM-Texas-Premiere-Double-Feature": fact(
    "How is this River Oaks showing listed?",
    "A double feature",
    ["A single feature", "A live concert", "A mystery screening"],
    "The listing title names two separate films.",
    LISTING,
  ),
  ARTIFICIAL: fact(
    "Who directed Artificial?",
    "Luca Guadagnino",
    ["Paolo Sorrentino", "Yorgos Lanthimos", "Damien Chazelle"],
    "The same filmmaker directed Call Me by Your Name.",
    WIKI,
  ),
  "BRAINS-ON-LIVE-YOUR-BRAIN-IS-MAGIC": fact(
    "Which podcast is Brains On Live: Your Brain Is Magic based on?",
    "Brains On!",
    ["Wow in the World", "But Why", "Smash Boom Best"],
    "The stage show is hosted by the creators of a kids science podcast.",
    "Brains On! events page",
  ),
  "CABALI-AND-THE-TIKI-MUG-OBSESSION-with-Filmmaker-QA": fact(
    "Who directed Cabali and the Tiki Mug Obsession?",
    "Josh Dragotta",
    ["Sam Pollard", "Judd Ehrlich", "Morgan Neville"],
    "The documentary follows a collector building a tiki bar for his mug collection.",
    "Dances With Films and the film site",
  ),
  "CAMERON-WINTER-AT-CARNEGIE-HALL": fact(
    "Who directed Cameron Winter at Carnegie Hall?",
    "Paul Thomas Anderson",
    ["Martin Scorsese", "Jonathan Demme", "Spike Jonze"],
    "The concert film was shot on 16mm and 35mm.",
    "Film at Lincoln Center and Variety",
  ),
  "Winter-Wonderland-CAROL": fact(
    "Who directed Carol?",
    "Todd Haynes",
    ["Gus Van Sant", "Tom Ford", "Lisa Cholodenko"],
    "The film adapts Patricia Highsmith's novel The Price of Salt.",
    WIKI,
  ),
  "Cinema-Spelunking--18": fact(
    "How long is Cinema Spelunking #18 listed as?",
    "120 minutes",
    ["90 minutes", "106 minutes", "145 minutes"],
    "This is a mystery screening, so use the running time printed on the River Oaks listing.",
    LISTING,
  ),
  "Cozy-Cinema-EVER-AFTER-A-CINDERELLA-STORY": fact(
    "Who directed Ever After?",
    "Andy Tennant",
    ["Penny Marshall", "Nancy Meyers", "Kenny Ortega"],
    "Drew Barrymore stars as Danielle in this Cinderella retelling.",
    WIKI,
  ),
  "DUNE-PART-THREE": fact(
    "Who directed Dune: Part Three?",
    "Denis Villeneuve",
    ["David Lynch", "Christopher Nolan", "Ridley Scott"],
    "He also directed the first two films in this Dune series.",
    WIKI,
  ),
  "EDIE-ARNOLD-IS-A-LOSER-with-Filmmaker-QA": fact(
    "Who directed Edie Arnold Is a Loser?",
    "Megan Rico and Kade Atwood",
    ["Greta Gerwig", "Olivia Wilde", "Emerald Fennell"],
    "The comedy is set at an all-girls Catholic school.",
    "SXSW and the film site",
  ),
  "FILMMAKER-SHOWCASE-0127": fact(
    "What does Filmmaker Showcase 0127 present?",
    "Short films by local filmmakers",
    ["One restored classic", "A live concert film", "A mystery feature"],
    "SWAMP and the Houston Cinema Arts Society host this monthly series at River Oaks.",
    "Houston Cinema Arts Society",
  ),
  "FROGMAN--FROGMAN-RETURNS--QA-w-Anthony-Cousins": fact(
    "Who directed both Frogman and Frogman Returns?",
    "Anthony Cousins",
    ["Adam Wingard", "Ti West", "James Wan"],
    "The double feature follows the Loveland Frogman, and the listing includes a filmmaker Q&A.",
    "Music Box Theatre and Sitges",
  ),
  "Winter-Wonderland-FEMALE-TROUBLE": fact(
    "Who directed Female Trouble?",
    "John Waters",
    ["John Carpenter", "George Romero", "Wes Craven"],
    "Divine stars as Dawn Davenport in this Baltimore comedy.",
    WIKI,
  ),
  "OK-Computer-FORBIDDEN-PLANET": fact(
    "Who directed Forbidden Planet?",
    "Fred M. Wilcox",
    ["Robert Wise", "Jack Arnold", "Irvin Yeaworth"],
    "The 1956 science-fiction film is set on the planet Altair IV.",
    WIKI,
  ),
  "French-Premiere-Presents-CLAUDE-MR-MISTIF": fact(
    "Who directed Claude?",
    "Clément Michel",
    ["François Ozon", "Cédric Klapisch", "Olivier Nakache"],
    "The French comedy follows a 76-year-old who ends up living with the children he avoided.",
    "Unifrance and the César Academy",
  ),
  "Phantom-Fest-INSECTASY": fact(
    "Who directed Insectasy?",
    "Angus Silver",
    ["David Cronenberg", "Julia Ducournau", "Brandon Cronenberg"],
    "The Canadian film follows Sadie and her fascination with insects.",
    "Fantasia and Wikipedia",
  ),
  "JANE-ELLIOT-AGAINST-THE-WORLD": fact(
    "Who directed Jane Elliott Against the World?",
    "Judd Ehrlich",
    ["Ava DuVernay", "Stanley Nelson", "Dawn Porter"],
    "The documentary follows the Iowa teacher known for the Blue Eyes/Brown Eyes exercise.",
    "Sundance and the film collaborative",
  ),
  "LIGHT-PILLAR": fact(
    "Who directed Light Pillar?",
    "Xu Zao",
    ["Hayao Miyazaki", "Makoto Shinkai", "Mamoru Hosoda"],
    "The animated feature follows a lonely janitor at a bankrupt film studio.",
    "Berlinale",
  ),
  "LOVE-LENSES---World-Premiere--Cast-and-Crew-QA": fact(
    "How long is Love Lenses listed as?",
    "48 minutes",
    ["72 minutes", "90 minutes", "105 minutes"],
    "The River Oaks listing prints the running time for this world premiere.",
    LISTING,
  ),
  "Live-Event-HUNTING-THE-IRISH-HEIRESS": fact(
    "What kind of show is Hunting the Irish Heiress?",
    "A one-man true-crime show",
    ["A feature film", "A concert film", "A mystery movie series"],
    "It is performed live on stage by the person who tracked the con artist.",
    "Johnathan Walton's live-show page",
  ),
  MINOTAUR: fact(
    "Who directed Minotaur?",
    "Andrey Zvyagintsev",
    ["Andrei Tarkovsky", "Nikita Mikhalkov", "Alexei German"],
    "The 2026 film is a loose adaptation of Claude Chabrol's The Unfaithful Wife.",
    WIKI,
  ),
  "Essentials-MODERN-TIMES": fact(
    "Who directed Modern Times?",
    "Charlie Chaplin",
    ["Buster Keaton", "Harold Lloyd", "Mack Sennett"],
    "The Tramp works on a factory assembly line in this 1936 comedy.",
    WIKI,
  ),
  "New-Restoration-CECIL-B-DEMENTED": fact(
    "Who directed Cecil B. Demented?",
    "John Waters",
    ["John Landis", "Mel Brooks", "Sam Raimi"],
    "A guerrilla film crew kidnaps a Hollywood star in this comedy.",
    WIKI,
  ),
  "New-Restoration-GOODBYE-SOUTH-GOODBYE": fact(
    "What year was Goodbye, South, Goodbye released?",
    "1996",
    ["1989", "2001", "2008"],
    "Hou Hsiao-hsien made this Taiwanese film in the mid-1990s.",
    WIKI,
  ),
  "OK-Computer-2001-A-SPACE-ODYSSEY": fact(
    "Who directed 2001: A Space Odyssey?",
    "Stanley Kubrick",
    ["Steven Spielberg", "George Lucas", "Ridley Scott"],
    "Arthur C. Clarke co-wrote the story for this 1968 science-fiction film.",
    WIKI,
  ),
  "OK-Computer-BIG-HERO-6": fact(
    "Which studio produced Big Hero 6?",
    "Walt Disney Animation Studios",
    ["Pixar", "DreamWorks Animation", "Illumination"],
    "The film features the inflatable healthcare robot Baymax.",
    WIKI,
  ),
  "OK-Computer-BLADE-RUNNER-2049-Presented-by-Bedrock-City-Comics-Co": fact(
    "Who directed Blade Runner 2049?",
    "Denis Villeneuve",
    ["Ridley Scott", "Christopher Nolan", "Alex Garland"],
    "Ryan Gosling plays Officer K in this 2017 sequel.",
    WIKI,
  ),
  "OK-Computer-BLADE-RUNNER-THE-FINAL-CUT-Presented-by-Bedrock-City-Comics-Co": fact(
    "Who directed Blade Runner?",
    "Ridley Scott",
    ["James Cameron", "Paul Verhoeven", "David Cronenberg"],
    "Harrison Ford plays Rick Deckard in this 1982 film.",
    WIKI,
  ),
  "OK-Computer-DIRE-DUPLICITY": fact(
    "Who directed Dire Duplicity?",
    "Neil Breen",
    ["Tommy Wiseau", "Uwe Boll", "James Nguyen"],
    "The filmmaker also wrote, produced, and stars in this 2026 film.",
    "IMDb and Rotten Tomatoes",
  ),
  "OK-Computer-EVILSPEAK": fact(
    "Who directed Evilspeak?",
    "Eric Weston",
    ["Wes Craven", "Tobe Hooper", "John Carpenter"],
    "The 1981 horror film is set at a military academy.",
    WIKI,
  ),
  "OK-Computer-GHOST-IN-THE-SHELL": fact(
    "Who directed the 1995 film Ghost in the Shell?",
    "Mamoru Oshii",
    ["Hayao Miyazaki", "Satoshi Kon", "Katsuhiro Otomo"],
    "The anime follows Public Security Section 9 and Major Motoko Kusanagi.",
    WIKI,
  ),
  "OK-Computer-HACKERS": fact(
    "Who directed Hackers?",
    "Iain Softley",
    ["Irwin Winkler", "Brett Leonard", "Kathryn Bigelow"],
    "The 1995 film follows a group of teenage computer hackers in New York.",
    WIKI,
  ),
  "OK-Computer-JOHNNY-MNEMONIC-IN-BLACK-AND-WHITE": fact(
    "Who directed Johnny Mnemonic?",
    "Robert Longo",
    ["Kathryn Bigelow", "Abel Ferrara", "Alex Proyas"],
    "Keanu Reeves plays a data courier in this 1995 film.",
    WIKI,
  ),
  "OK-Computer-THE-WILD-ROBOT": fact(
    "Who directed The Wild Robot?",
    "Chris Sanders",
    ["Dean DeBlois", "Pete Docter", "Brad Bird"],
    "The animated film follows a robot named Roz on a wild island.",
    WIKI,
  ),
  "OK-Computer-OFFICE-SPACE": fact(
    "Who directed Office Space?",
    "Mike Judge",
    ["Adam McKay", "Jay Roach", "Todd Phillips"],
    "The comedy follows cubicle workers at Initech.",
    WIKI,
  ),
  "PHANTOM-FEST-Enter-the-Woo-niverse-A-FACEOFF-30th-Anniversary-Screening--Blowout": fact(
    "Who directed Face/Off?",
    "John Woo",
    ["John McTiernan", "Michael Bay", "Renny Harlin"],
    "Nicolas Cage and John Travolta swap faces in this 1997 action film.",
    WIKI,
  ),
  "ISHIDA-Dance-Company-Presents-PARIS-TEXAS": fact(
    "Who directed Paris, Texas?",
    "Wim Wenders",
    ["Werner Herzog", "Rainer Werner Fassbinder", "Volker Schlöndorff"],
    "Harry Dean Stanton plays Travis in this 1984 road film.",
    WIKI,
  ),
  "Phantom-Fest-REMOTE-Houston-Premiere--QA-with-director-Steven-DeGennaro": fact(
    "Who directed Remote?",
    "Steven DeGennaro",
    ["James Wan", "Ari Aster", "Jordan Peele"],
    "The River Oaks Houston premiere listing includes a Q&A with the director.",
    "River Oaks listing and Austin Film Festival",
  ),
  "Phantom-Fest-SUSPIRIA-with-Live-Score": fact(
    "Who directed the 1977 film Suspiria?",
    "Dario Argento",
    ["Luca Guadagnino", "Mario Bava", "Michele Soavi"],
    "This River Oaks showing is the 99-minute original, presented with a live score.",
    WIKI,
  ),
  "Phantom-Fest-YOU-ARE-NOW-ENTERING-THE-CRITTER-DIMENSION": fact(
    "What kind of program is You Are Now Entering the Critter Dimension?",
    "A short film program",
    ["A single feature film", "A live concert", "A mystery screening"],
    "The River Oaks listing includes shorts such as Richard Goes on a Date.",
    LISTING,
  ),
  "Poison-Girl-Presents-DIVA": fact(
    "Who directed Diva?",
    "Jean-Jacques Beineix",
    ["Luc Besson", "Jean-Pierre Jeunet", "Leos Carax"],
    "The 1981 French thriller follows a postman who records an opera singer.",
    WIKI,
  ),
  "OK-Computer-PROBLEMISTA": fact(
    "Who directed Problemista?",
    "Julio Torres",
    ["Bo Burnham", "John Early", "Cole Escola"],
    "The filmmaker also stars as Alejandro, an aspiring toy designer.",
    WIKI,
  ),
  "ROCKY-HORROR-PICTURE-SHOW-with-The-Royal-Mystic-Order-of-CHAOS": fact(
    "Who directed The Rocky Horror Picture Show?",
    "Jim Sharman",
    ["Richard O'Brien", "Ken Russell", "Brian De Palma"],
    "Tim Curry stars as Dr. Frank-N-Furter.",
    WIKI,
  ),
  "OK-Computer-ROBOCOP": fact(
    "Who directed RoboCop?",
    "Paul Verhoeven",
    ["James Cameron", "John McTiernan", "Walter Hill"],
    "Peter Weller plays the cyborg police officer in this 1987 film.",
    WIKI,
  ),
  "OK-Computer-SNEAKERS": fact(
    "Who directed Sneakers?",
    "Phil Alden Robinson",
    ["Sydney Pollack", "Ivan Reitman", "Ron Howard"],
    "Robert Redford leads a team of security experts in this 1992 film.",
    WIKI,
  ),
  "OK-Computer-SOLARIS": fact(
    "Who directed the 1972 film Solaris?",
    "Andrei Tarkovsky",
    ["Steven Soderbergh", "Stanley Kubrick", "Andrei Konchalovsky"],
    "The film adapts Stanisław Lem's novel about a space station orbiting Solaris.",
    WIKI,
  ),
  "OK-Computer-STAR-TREK-FIRST-CONTACT": fact(
    "Who directed Star Trek: First Contact?",
    "Jonathan Frakes",
    ["Nicholas Meyer", "J. J. Abrams", "Leonard Nimoy"],
    "The film features the Borg and the starship Enterprise-E.",
    WIKI,
  ),
  "STRAIGHT-CIRCLE": fact(
    "Who directed Straight Circle?",
    "Oscar Hudson",
    ["Yorgos Lanthimos", "Ari Aster", "Robert Eggers"],
    "The film follows two enemy soldiers on a remote desert border.",
    "British Council and BFI",
  ),
  "THE-BULLDOGS-with-Filmmaker-QA": fact(
    "Who directed The Bulldogs?",
    "Noah Dixon and Ori Segev",
    ["Laura Poitras", "Alex Gibney", "Davis Guggenheim"],
    "The documentary follows East Palestine, Ohio, after a 2023 train derailment.",
    "Deadline and Antenna Releasing",
  ),
  "OK-Computer-THE-BLACK-HOLE": fact(
    "Who directed The Black Hole?",
    "Gary Nelson",
    ["Irvin Kershner", "Nicholas Meyer", "Robert Wise"],
    "The 1979 Disney science-fiction film follows the spaceship Palomino.",
    WIKI,
  ),
  "THE-DEBUT": fact(
    "Who directed The Debut?",
    "Jesse Eisenberg",
    ["Noah Baumbach", "Greta Gerwig", "Kenneth Lonergan"],
    "Julianne Moore plays a housewife cast in a community-theater musical.",
    WIKI,
  ),
  "Winter-Wonderland-THE-GRAND-BUDAPEST-HOTEL": fact(
    "Who directed The Grand Budapest Hotel?",
    "Wes Anderson",
    ["Noah Baumbach", "Sofia Coppola", "Alexander Payne"],
    "Ralph Fiennes plays concierge Gustave H. in this 2014 film.",
    WIKI,
  ),
  "Winter-Wonderland-THE-HUDSUCKER-PROXY": fact(
    "Who directed The Hudsucker Proxy?",
    "Joel and Ethan Coen",
    ["The Farrelly brothers", "The Wachowskis", "The Safdie brothers"],
    "The 1994 comedy follows a mailroom clerk installed as company president.",
    WIKI,
  ),
  "OK-Computer-THE-IRON-GIANT": fact(
    "Who directed The Iron Giant?",
    "Brad Bird",
    ["Pete Docter", "Andrew Stanton", "Chris Sanders"],
    "A boy named Hogarth befriends a giant robot in this 1999 animated film.",
    WIKI,
  ),
  "OK-Computer-THE-LAWNMOWER-MAN": fact(
    "Who directed The Lawnmower Man?",
    "Brett Leonard",
    ["Paul Verhoeven", "Kathryn Bigelow", "Renny Harlin"],
    "The 1992 film follows a gardener drawn into a virtual-reality experiment.",
    WIKI,
  ),
  "OK-Computer-THE-SOCIAL-NETWORK": fact(
    "Who directed The Social Network?",
    "David Fincher",
    ["Aaron Sorkin", "Danny Boyle", "Bennett Miller"],
    "The film dramatizes the founding of Facebook.",
    WIKI,
  ),
  "OK-Computer-THE-TERMINATOR": fact(
    "Who directed The Terminator?",
    "James Cameron",
    ["Paul Verhoeven", "Ridley Scott", "John McTiernan"],
    "Arnold Schwarzenegger plays the cyborg sent back to 1984.",
    WIKI,
  ),
  "Winter-Wonderland-THE-THIN-MAN": fact(
    "Who directed The Thin Man?",
    "W. S. Van Dyke",
    ["Howard Hawks", "Frank Capra", "Ernst Lubitsch"],
    "William Powell and Myrna Loy play Nick and Nora Charles.",
    WIKI,
  ),
  TUTU: fact(
    "Who directed Tutu?",
    "Sam Pollard",
    ["Spike Lee", "Ava DuVernay", "Stanley Nelson"],
    "The documentary is a portrait of Archbishop Desmond Tutu.",
    "Berlinale and Deadline",
  ),
  "UGLY-CRY": fact(
    "Who directed Ugly Cry?",
    "Emily Robinson",
    ["Bo Burnham", "Olivia Wilde", "Emerald Fennell"],
    "The film follows an actor who is told she has an ugly cry.",
    "SXSW and the film site",
  ),
  "OK-Computer-WALL-E": fact(
    "Who directed WALL-E?",
    "Andrew Stanton",
    ["Pete Docter", "Brad Bird", "Lee Unkrich"],
    "The Pixar film follows a waste-collecting robot left on Earth.",
    WIKI,
  ),
  WERWULF: fact(
    "Who directed Werwulf?",
    "Robert Eggers",
    ["Ari Aster", "Jordan Peele", "David Lowery"],
    "The 2026 horror film is set in 14th-century England.",
    "Focus Features and Wikipedia",
  ),
  x: fact(
    "What is the listed title for this showing?",
    "X",
    ["Y", "Z", "Untitled"],
    "The catalog title for this showing is a single letter.",
    LISTING,
  ),
  "OK-Computer-YOUVE-GOT-MAIL": fact(
    "Who directed You've Got Mail?",
    "Nora Ephron",
    ["Nancy Meyers", "Penny Marshall", "Garry Marshall"],
    "Tom Hanks and Meg Ryan play rival bookstore owners who meet online.",
    WIKI,
  ),
  "OK-Computer-ZARDOZ": fact(
    "Who directed Zardoz?",
    "John Boorman",
    ["Nicolas Roeg", "Ken Russell", "Stanley Kubrick"],
    "Sean Connery stars in this 1974 science-fiction film.",
    WIKI,
  ),
};

export function cleanMovieTitle(title: string) {
  return title
    .replace(/^(OK Computer|Winter Wonderland|Phantom Fest|Cozy Cinema|Essentials|New Restoration|Advance Screening|French Premiere Presents|Poison Girl Presents|Live Event)\s*:\s*/i, "")
    .replace(/\s+with\s+.+$/i, "")
    .replace(/\s*\([^)]*Presented by[^)]*\)\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function listingFact(movie: {
  title: string;
  runtime?: number | null;
  rating?: string | null;
}, otherTitles: string[] = []): FactQuestion {
  const title = cleanMovieTitle(movie.title) || movie.title;
  if (movie.runtime && movie.runtime > 0) {
    const runtime = movie.runtime;
    const wrong = [runtime + 11, Math.max(40, runtime - 14), runtime + 23]
      .map((value) => `${value} minutes`)
      .filter((label, index, all) => label !== `${runtime} minutes` && all.indexOf(label) === index);
    while (wrong.length < 3) wrong.push(`${runtime + 30 + wrong.length} minutes`);
    return fact(
      `How long is ${title} listed as?`,
      `${runtime} minutes`,
      wrong.slice(0, 3) as [string, string, string],
      "The River Oaks listing prints the running time for this showing.",
      LISTING,
    );
  }
  if (movie.rating) {
    const ratings = ["G", "PG", "PG-13", "R", "NC-17", "NR"].filter((rating) => rating !== movie.rating);
    return fact(
      `What rating is listed for ${title}?`,
      movie.rating,
      ratings.slice(0, 3) as [string, string, string],
      "The River Oaks listing prints the rating for this showing.",
      LISTING,
    );
  }
  const distractors = otherTitles.filter((item) => item && item !== movie.title).slice(0, 3);
  while (distractors.length < 3) distractors.push(`Another River Oaks listing ${distractors.length + 1}`);
  return fact(
    "What is the listed title for this showing?",
    movie.title,
    distractors as [string, string, string],
    "Use the title printed for this showing in the River Oaks catalog.",
    LISTING,
  );
}

export function hintRevealsAnswer(question: FactQuestion) {
  const hint = question.hint.toLowerCase();
  const answer = question.correct.toLowerCase();
  if (!question.hint.trim() || hint.includes(answer)) return true;
  return question.wrong.some((choice) => choice.toLowerCase() === answer);
}

export function shuffleChoices(question: FactQuestion, ids: string[]) {
  const labels = [question.correct, ...question.wrong];
  const choices = labels.map((label, index) => ({ id: ids[index] ?? `c${index}`, label }));
  for (let index = choices.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [choices[index], choices[swap]] = [choices[swap], choices[index]];
  }
  const correct = choices.find((choice) => choice.label === question.correct);
  return { choices, correctId: correct?.id ?? choices[0].id };
}

export function publicFact(
  challengeId: string,
  prompt: string,
  choices: { id: string; label: string }[],
  hint?: string,
): PublicFact {
  const published: PublicFact = {
    challengeId,
    prompt,
    choices: choices.map((choice) => ({ id: choice.id, label: choice.label })),
  };
  if (hint) published.hint = hint;
  return published;
}

export function retryDelayMs(wrongCount: number) {
  if (wrongCount >= 8) return 20_000;
  return 800;
}
