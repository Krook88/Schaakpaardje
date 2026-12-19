/**
 * De voornamen die Pip kan uitspreken ("Hoi Maartje!"). Besloten door Kaj, december 2026;
 * hoe het werkt staat in src/audio/naam.ts.
 *
 * De VOLGORDE is de inspreekvolgorde: met een krap budget komen de namen die de meeste
 * kinderen hebben eerst aan de beurt (scripts/namen-render.ts, na EERST).
 *
 * De eerste 657 komen uit de Nederlandse Voornamenbank van het Meertens Instituut
 * (nvb.meertens.knaw.nl/topnamen, opgehaald 19 december 2026): eerst de landelijke top 100
 * jongens en meisjes van 2012 tot en met 2022, gerangschikt op het totaal; dan wat er in de
 * provinciale lijsten van 2018, 2020 en 2022 bij komt; dan de landelijke lijsten van 1995
 * tot en met 2011. De rest vult aan tot duizend: eerst een eigen lijst van veelgegeven
 * namen, dan de Vlaamse voornamenlijsten uit @zxcvbn-ts/language-nl-be (MIT).
 * Mist een naam die veel voorkomt, zet hem erbij; hij wordt bij de volgende release
 * ingesproken, voor beide stemmen. "Hoi " plus de naam kost per stem ongeveer zoveel
 * credits als tekens.
 *
 * Schrijf de naam zoals hij op een kaartje staat: hoofdletter, accenten ("Zoë", "Loïs").
 * De app zoekt zonder hoofdletters en accenten, dus wie "zoe" typt, hoort Zoë.
 */
/** Deze gaan voor bij het inspreken, op verzoek van Kaj; daarna de lijst op volgorde. */
export const EERST: readonly string[] = ['Maartje', 'Tygo', 'Nova']

export const NAMEN: readonly string[] = [
  'Noah', 'Emma', 'Daan', 'Lucas', 'Sem', 'Sophie', 'Levi', 'Finn', 'Tess', 'Julia', 'Milan',
  'Luuk', 'Mila', 'Bram', 'Liam', 'Zoë', 'Anna', 'Sam', 'Sara', 'Jesse', 'Mees', 'Eva', 'Evi',
  'Lotte', 'Saar', 'Thomas', 'Max', 'Nora', 'Thijs', 'Liv', 'Yara', 'Lieke', 'Lynn', 'Noor',
  'Fenna', 'Adam', 'Lars', 'Noud', 'Fleur', 'Luca', 'Julian', 'Isa', 'Benjamin', 'Olivia',
  'Sarah', 'Maud', 'Ruben', 'Siem', 'James', 'Milou', 'Jayden', 'Lisa', 'Gijs', 'Roos', 'Teun',
  'Stijn', 'Nina', 'Mats', 'Elin', 'Noa', 'Lauren', 'Sofie', 'Hugo', 'Boaz', 'Tim', 'Nova',
  'Jens', 'Sven', 'Mason', 'Guus', 'Dex', 'Jan', 'Vince', 'Floris', 'Loïs', 'Olivier', 'David',
  'Lina', 'Tijn', 'Emily', 'Jack', 'Esmee', 'Ryan', 'Joep', 'Ties', 'Jasmijn', 'Cas', 'Amy',
  'Hannah', 'Luna', 'Jurre', 'Daniël', 'Tom', 'Ella', 'Tygo', 'Feline', 'Julie', 'Sanne',
  'Willem', 'Vera', 'Sophia', 'Naomi', 'Pepijn', 'Liz', 'Roan', 'Fien', 'Fedde', 'Sofia',
  'Isabella', 'Bo', 'Jason', 'Mohammed', 'Mohamed', 'Tobias', 'Lara', 'Dean', 'Elise', 'Femke',
  'Morris', 'Anne', 'Xavi', 'Dani', 'Amber', 'Floor', 'Rayan', 'Lizzy', 'Maria', 'Norah',
  'Pim', 'Mick', 'Owen', 'Hidde', 'Charlotte', 'Suze', 'Senn', 'Samuel', 'Quinn', 'Niek',
  'Hailey', 'Jill', 'Veerle', 'Isabel', 'Abel', 'Fenne', 'Joshua', 'Rosa', 'Elena', 'Mia',
  'Nathan', 'Aiden', 'Johannes', 'Linde', 'Tessa', 'Stan', 'Puck', 'Eline', 'Ivy', 'Benthe',
  'Fay', 'Jace', 'Kai', 'Alexander', 'Cato', 'Zayn', 'Lize', 'Rosalie', 'Dylan', 'Iris',
  'Merel', 'Job', 'Casper', 'Evy', 'Lana', 'Lola', 'Thijmen', 'Boris', 'Jaxx', 'Jax', 'Livia',
  'Pieter', 'Lena', 'Nikki', 'Otis', 'Joris', 'Koen', 'Simon', 'Juul', 'Lily', 'Lenn', 'Liva',
  'Jip', 'Kiki', 'Fiene', 'Jelle', 'Johanna', 'Elif', 'Melle', 'Hanna', 'Jake', 'Sepp', 'Jasper',
  'Ezra', 'Niels', 'Bas', 'Oliver', 'Amira', 'Maeve', 'Romy', 'Suus', 'Noé', 'Anouk', 'Moos',
  'Elias', 'Joey', 'Nick', 'Senna', 'Duuk', 'Oscar', 'Stef', 'Fem', 'Jade', 'Sterre', 'Robin',
  'Damian', 'Romée', 'Bente', 'Rosie', 'Kyan', 'Amir', 'Loek', 'Charlie', 'Mirthe', 'Cornelis',
  'Lise', 'Ilse', 'Loua', 'Indy', 'Marit', 'Chloë', 'Demi', 'Jolie', 'Kate', 'Daley', 'Timo',
  'Ted', 'Joah', 'Laura', 'Nolan', 'June', 'Lio', 'Nienke', 'Hendrik', 'Rens', 'Isis', 'Logan',
  'Sep', 'Lou', 'Jelte', 'Vajèn', 'Elisa', 'Maya', 'Yuna', 'Nola', 'Quinten', 'Justin', 'Keano',
  'Jaylinn', 'Scott', 'Fabian', 'Juna', 'Kaj', 'Pip', 'Jim', 'Mike', 'Jonathan', 'Ravi',
  'Mika', 'Joël', 'Inaya', 'Sef', 'Milo', 'Jonah', 'Lot', 'Jet', 'Philou', 'Mae', 'Myrthe',
  'Guusje', 'Jula', 'Louise', 'Ayla', 'Mara', 'Aya', 'Jacob', 'Joas', 'Aaron', 'Aron', 'Mare',
  'Elijah', 'Nore', 'Silke', 'Gerrit', 'Raf', 'Hamza', 'Maryam', 'Vik', 'Odin', 'Felix',
  'Noëlle', 'Amélie', 'Wout', 'Isra', 'Leon', 'Pleun', 'Alina', 'Fardau', 'Jinthe', 'Julius',
  'Jonas', 'Mayson', 'Jules', 'Twan', 'Arthur', 'Kay', 'Yfke', 'Marinus', 'Jesper', 'Vic',
  'Raff', 'Lewis', 'Tuur', 'Nine', 'Omar', 'Marrit', 'Louis', 'Jort', 'Muhammed', 'Liyana',
  'Evan', 'Lukas', 'Cornelia', 'Zayd', 'Mace', 'Yusuf', 'Ivar', 'Adriaan', 'Adriana', 'Jackie',
  'Marije', 'Leah', 'Novi', 'Klaas', 'Nynke', 'Jorrit', 'Lev', 'Mira', 'Bodhi', 'Vieve',
  'Janna', 'Soof', 'Seth', 'Leendert', 'Rixt', 'Youssef', 'Jinte', 'Elisabeth', 'Marie',
  'Philip', 'Ali', 'Jorn', 'Albert', 'Matteo', 'Ivan', 'Marley', 'Loa', 'Ibrahim', 'Faas',
  'Riley', 'Emir', 'Hylke', 'Lux', 'Brent', 'Jacobus', 'Sverre', 'Jildou', 'Bobbi', 'Noan',
  'Ylse', 'Bibi', 'Djurre', 'Abraham', 'Tren', 'Jilles', 'Faye', 'Ruby', 'Jacoba', 'Lex',
  'Sil', 'Catharina', 'Imran', 'Elizabeth', 'Doutzen', 'Elske', 'Brecht', 'Jamie', 'Kjeld',
  'Ferre', 'Isabelle', 'Jolien', 'Jayson', 'Ayoub', 'Dirk', 'Mette', 'Neeltje', 'Valentijn',
  'Tieme', 'Lexi', 'Jur', 'Jelmer', 'Helena', 'Janne', 'Sten', 'Jisse', 'Maarten', 'Jannetje',
  'Emilia', 'Vigo', 'Naud', 'Jitse', 'Marin', 'Maatje', 'Grietje', 'Donna', 'Josephine',
  'Ninthe', 'Joes', 'Niene', 'Laurens', 'Jop', 'Marretje', 'Ömer', 'Rienk', 'Amarins', 'Hendrika',
  'Mohamad', 'Pien', 'Hafsa', 'Arne', 'Douwe', 'Jent', 'Ayden', 'Madelief', 'Kian', 'Teije',
  'Kees', 'Zeynep', 'Frenkie', 'Lucy', 'Merle', 'Juda', 'Luc', 'Pieternella', 'Luke', 'Mart',
  'Matthijs', 'Stella', 'Bodi', 'Flore', 'Zara', 'Dion', 'Florian', 'Moussa', 'Zoey', 'Lott',
  'Miles', 'Millie', 'Harvey', 'Mateo', 'Miran', 'Jordan', 'Noëlla', 'Rhodé', 'Vesper', 'Jay',
  'Mohammad', 'Alex', 'Tyler', 'Lisanne', 'Fer', 'Florine', 'Cataleya', 'Mayra', 'Alie',
  'Sham', 'Micha', 'Joost', 'Collin', 'Christina', 'Wilhelmina', 'Beau', 'Victor', 'Kaylee',
  'Aaliyah', 'Ziva', 'Luka', 'Abe', 'Hidaya', 'Boet', 'Meike', 'Sev', 'Maxim', 'Ize', 'Quin',
  'Yves', 'Linn', 'Silvan', 'Len', 'Marten', 'Redmer', 'Jildau', 'Eef', 'Leanne', 'Bauke',
  'Wessel', 'Hielke', 'Fimme', 'Wesley', 'Famke', 'Yinthe', 'Imke', 'Kevin', 'Rick', 'Britt',
  'Kim', 'Sander', 'Bart', 'Martijn', 'Wouter', 'Michelle', 'Mark', 'Jeroen', 'Dennis', 'Danique',
  'Melissa', 'Jordy', 'Daphne', 'Maaike', 'Stefan', 'Roy', 'Manon', 'Denise', 'Jeffrey',
  'Michael', 'Esther', 'Sjoerd', 'Daniëlle', 'Vincent', 'Patrick', 'Maartje', 'Melanie',
  'Kelly', 'Jennifer', 'Rik', 'Sharon', 'Kirsten', 'Tristan', 'Sebastiaan', 'Danny', 'Chantal',
  'Carmen', 'Marieke', 'Joyce', 'Kimberly', 'Suzanne', 'Mandy', 'Brian', 'Youri', 'Marijn',
  'Remco', 'Rachel', 'Simone', 'Renske', 'Jarno', 'Kyra', 'Quinty', 'Jessica', 'Bryan', 'Jordi',
  'Inge', 'Larissa', 'Robert', 'Ricardo', 'Mitchell', 'Frank', 'Kimberley', 'Jochem', 'Ashley',
  'Samantha', 'Linda', 'Nicole', 'Judith', 'Celine', 'Dominique', 'Tycho', 'Marc', 'Maxime',
  'Sabine', 'Rianne', 'Marco', 'Steven', 'Tara', 'Erik', 'Nathalie', 'Joëlle', 'Cheyenne',
  'Tamara', 'Peter', 'Mathijs', 'Yannick', 'Nikita', 'Christiaan', 'Marloes', 'Claudia',
  'Richard', 'Menno', 'Giovanni', 'Bob', 'Michiel', 'Dave', 'Marjolein', 'Saskia', 'Megan',
  'Wendy', 'Nadine', 'Dewi', 'Rob', 'Lorenzo', 'Glenn', 'Paul', 'Mitchel', 'Priscilla', 'Melvin',
  'Johan', 'Rutger', 'Jari', 'Floortje', 'Cynthia', 'Britney', 'Chris', 'Rebecca', 'Janneke',
  'Dylano', 'Loes', 'Daisy', 'Nadia', 'Mariska', 'Gwen', 'Muhammad', 'Ilyas', 'Mads', 'Rafael',
  'Siebe', 'Silas', 'Ward', 'Eymen', 'Kerem', 'Mert', 'Yasin', 'Bilal', 'Zakaria', 'Anas',
  'Ilias', 'Ahmed', 'Adem', 'Yassin', 'Aras', 'Deniz', 'Arda', 'Kenan', 'Lowie', 'Meis',
  'Nout', 'Olaf', 'Sami', 'Thom', 'Tijmen', 'Wolf', 'Wim', 'Xander', 'Yorick', 'Ziggy', 'Hayden',
  'Mylan', 'Romeo', 'Bobby', 'Evert', 'Fender', 'Freek', 'Gert', 'Hein', 'Ivo', 'Loet', 'Mauro',
  'Merijn', 'Nino', 'Noam', 'Pelle', 'Ramon', 'Reinier', 'Sietse', 'Taco', 'Tijs', 'Vos',
  'Wiebe', 'Wolter', 'Fatima', 'Hiba', 'Ines', 'Malak', 'Meryem', 'Nour', 'Rania', 'Salma',
  'Yasmina', 'Ecrin', 'Defne', 'Azra', 'Eslem', 'Hira', 'Jente', 'Sienna', 'Lieve', 'Selin',
  'Valerie', 'Wende', 'Dina', 'Dunya', 'Ilona', 'Ise', 'Jara', 'Joy', 'Keet', 'Lyla', 'Marlou',
  'Nena', 'Odette', 'Pippa', 'Rifka', 'Saartje', 'Teuntje', 'Vive', 'Wies', 'Xenia', 'Yentl',
  'Zofia', 'Alicia', 'Aurora', 'Aylin', 'Dana', 'Feyza', 'Ilja', 'Jana', 'Jasmine', 'Kyara',
  'Lia', 'Liya', 'Maryem', 'Rinske', 'Sena', 'Tamar', 'Tirza', 'Yasmine', 'Zahra', 'Robbe',
  'Seppe', 'Lore', 'Hanne', 'Kobe', 'Senne', 'Mathis', 'Kato', 'Axelle', 'Mathias', 'Febe',
  'Camille', 'Jarne', 'Kaat', 'Dries', 'Rune', 'Lien', 'Lander', 'Juliette', 'Margot', 'Matthias',
  'Ellen', 'Gilles', 'Warre', 'Tibo', 'Pauline', 'Emiel', 'Arno', 'Yana', 'Marthe', 'Laure',
  'Renée', 'Elien', 'Margaux', 'Anaïs', 'Paulien', 'Lennert', 'Alice', 'Nicolas', 'Jef',
  'Viktor', 'Justine', 'Emile', 'Fran', 'Mona', 'Emilie', 'Wannes', 'Axel', 'Sien', 'Aline',
  'Lies', 'Cédric', 'Nele', 'Toon', 'Thibo', 'Leonie', 'Ine', 'Anke', 'Andreas', 'Loïc',
  'Oona', 'Thibault', 'Ben', 'Rani', 'Mathieu', 'Astrid', 'Gust', 'Lieze', 'Tine', 'Joren',
  'Stien', 'Henri', 'Aurélie', 'Ian', 'Gitte', 'Kasper', 'Hannelore', 'Lucie', 'Kiara', 'Thibaut',
  'Clara', 'Zita', 'Miel', 'Guillaume', 'Victoria', 'Amina', 'Nand', 'Delphine', 'Alyssa',
  'Estelle', 'Arnaud', 'Joppe', 'Maurice', 'Evelien', 'Caro', 'Elke', 'Joran', 'Chiara',
  'Younes', 'Joke', 'Anthony', 'Alexia', 'Julien', 'Flor', 'Stephanie', 'Morgane', 'William',
  'Billie', 'Remi', 'Kamiel', 'Marcel', 'Thor', 'Margo', 'Tibe', 'Gianni', 'Imane', 'Dieter',
  'Briek', 'Ellie', 'Nel', 'Dario', 'Bert', 'Annelies', 'Matisse', 'Maxine', 'Leander', 'Axl',
  'Florence', 'Liene', 'Hannes', 'Alexandra', 'Nona', 'Maité', 'Alix', 'Charles', 'Stefanie',
  'Manou', 'Elize', 'Bent', 'Chelsea', 'Staf', 'Frauke', 'Gabriel', 'Nils', 'Farah', 'Lobke',
  'Caroline', 'Mil', 'Bjorn', 'Céleste', 'Anton', 'Yassine', 'Shana', 'Joachim', 'Nette',
  'Kenneth', 'Hajar', 'Estée', 'Mirte', 'Tijl', 'Pieter-Jan', 'Caitlin', 'Kenzo', 'Dorien',
  'Yarne', 'Nell', 'Thibeau', 'Leen', 'Karen', 'Eden', 'Marte', 'Bjarne', 'Gaëlle', 'Karel',
  'Amelia', 'Ellis', 'Yoran', 'Matthew', 'Sebastian', 'Yousra', 'Ayman', 'Laurien', 'Cyriel',
  'Alessio', 'Babette', 'Liese', 'Diego', 'Noémie', 'Raphaël', 'Chelsey', 'Giel', 'Ilana',
  'Fons', 'Dante', 'Elodie', 'Alexandre', 'Kjell', 'Korneel', 'Alec', 'Kiana', 'Elle', 'Flo',
  'Yaro', 'Yanis', 'Andres', 'Nelle', 'Kyano', 'Leandro', 'Marwa', 'Anissa', 'Kenny', 'Roxanne',
  'Jozefien', 'Kyana', 'Tiebe', 'Mattis', 'Marlies', 'Jeff', 'Lili', 'Renzo', 'Dieuwke',
  'Enes', 'Ethan', 'Frederik', 'Soraya', 'Zeno', 'Valentina',
]
