<?php
/**
 * De eigen teller van Schaakmaatje: gedeelde regels voor ontvangen en tonen.
 *
 * Draait op de eigen webhosting (TransIP), zonder dienst van buiten en zonder kosten.
 * Er wordt niets bewaard over een kind of een bezoeker: geen IP-adres, geen cookie, geen
 * ID. Alleen losse tellingen ("les toren-1 is begonnen") met het uur waarin ze binnenkwamen.
 * Wat er binnenkomt wordt hier streng gecontroleerd: een onbekende telling, eigenschap of
 * waarde wordt geweigerd, zodat er ook met een vervalst bericht geen tekst in komt.
 *
 * Geschreven voor PHP 7.4 en nieuwer: welke versie de hosting draait, weten we niet zeker.
 */

if (!defined('TELLER')) {
    http_response_code(403);
    exit;
}

/** Dezelfde lijst als in tests/tellen.test.ts. Iets nieuws tellen? Daar ook bijzetten. */
const TELLINGEN = [
    'pageview' => [],
    'Les begonnen' => ['les', 'hervat', 'apparaat', 'binnen'],
    'Les af' => ['les', 'sterren'],
    'Les gestopt' => ['les', 'fase'],
    'Partij' => ['tegen', 'uitslag'],
    'Minispel rondje' => ['spel', 'rondje'],
    'Bezoek' => ['geoefend'],
    'Speelduur' => ['duur'],
    'Profiel gemaakt' => ['na'],
    'Eerste opgave' => ['les'],
    'Opgave lastig' => ['les', 'opgave', 'hulp'],
    'Gedeeld' => ['hoe', 'waar'],
    'Held naar les' => [],
    'Stem' => ['bron', 'stemkeuze'],
    'Uitleg' => ['les', 'einde', 'zin', 'doorgetikt', 'stem'],
    'Geluid' => ['aan', 'door'],
    'Terugblik' => ['soort'],
    'Regel naar les' => ['onderwerp', 'plek', 'apparaat'],
    'Toestel' => ['moment', 'toestel', 'systeem', 'open'],
];

/**
 * Eigenschappen met een vaste keuze: een andere waarde wordt geweigerd, zodat het dashboard
 * geen onzin stil als "niet nieuw" telt. Alleen voor de eigenschappen van november 2026;
 * de oudere krijgen het als ze toch worden aangepast.
 */
const VASTE_WAARDEN = [
    'apparaat' => ['nieuw', 'bekend'],
    'binnen' => ['ja', 'nee'],
    'bron' => ['opname', 'apparaat'],
    'stemkeuze' => ['vrouw', 'man'],
    'einde' => ['verder', 'weg'],
    'doorgetikt' => ['geen', 'soms', 'meestal'],
    'stem' => ['aan', 'uit'],
    'aan' => ['ja', 'nee'],
    'door' => ['kind', 'ouder'],
    'soort' => ['gemist', 'mooi'],
    'plek' => ['boven', 'onder', 'begin'],
    'moment' => ['bezoek', 'eerste opgave', 'les af'],
    'toestel' => ['telefoon', 'tablet', 'computer'],
    'systeem' => ['ios', 'android', 'windows', 'mac', 'chromebook', 'anders'],
    'open' => ['app', 'browser'],
];

/**
 * Zoekmachines en meetprogramma's: dezelfde lijst als `BOT` in src/progress/tellen.ts.
 * De User-Agent wordt alleen gelezen om te weigeren, en nooit bewaard.
 */
const BOT = '#googlebot|google-inspectiontool|googleother|storebot-google|google-read-aloud|mediapartners-google|apis-google|adsbot|bingbot|bingpreview|yandexbot|yandexrender|gptbot|oai-searchbot|claudebot|amazonbot|perplexitybot|baiduspider|duckduckbot|slurp|applebot|petalbot|semrush|ahrefs|mj12bot|dotbot|facebookexternalhit|crawler|spider|headlesschrome|lighthouse|pagespeed|gtmetrix|python-requests|curl\/|wget#i';

function isBot(): bool
{
    $ua = isset($_SERVER['HTTP_USER_AGENT']) && is_string($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    return preg_match(BOT, $ua) === 1;
}

/** Dezelfde regel als `pad()` in src/progress/tellen.ts: alleen schermen van de app. */
const BEKEND_PAD = '#^/(|(les|lessen|kaart|spel|spelen|stal|ouders|over|diploma|opfrissen|contact|schaakregels|schaakclub|sitemap|over-schaakmaatje|privacy|scholen|artikelen)(/[a-z0-9-]+)?/|onbekend/)$#';

/** Tot en met deze dag neemt de teller 'Les begonnen' nog aan in de vorm van vóór november 2026. */
const OUDE_LES_TOT = '2026-12-31';
// 'Stem' kreeg op 19 december 2026 'stemkeuze' (vrouw of man). Een tabblad met de vorige versie
// stuurt alleen bron; dat mag tot en met deze dag, daarna kan de regel weg.
const OUDE_STEM_TOT = '2027-01-31';

/** Grootste dagbestand. Daarboven wordt niets meer bewaard: zo kan niemand de schijf vullen. */
const MAX_DAG = 1024 * 1024; // ruim 10.000 echte tellingen

/** Een binnengekomen bericht naar een nette regel, of null als er iets niet klopt. */
function schoonmaken(array $in): ?array
{
    $naam = isset($in['name']) && is_string($in['name']) ? $in['name'] : '';
    if (!array_key_exists($naam, TELLINGEN)) return null;

    $pad = isset($in['url']) && is_string($in['url']) ? $in['url'] : '';
    if (!preg_match(BEKEND_PAD, $pad)) $pad = '/onbekend/';

    $props = [];
    $gekregen = isset($in['props']) && is_array($in['props']) ? $in['props'] : [];
    // Precies de eigenschappen van de lijst, niet meer en niet minder.
    $sleutels = array_keys($gekregen);
    sort($sleutels);
    $nodig = TELLINGEN[$naam];
    sort($nodig);
    // De overgang van oktober ('Profiel gemaakt' zonder 'na') is weg (fase 4, december 2026).
    // Die van november blijft tot en met OUDE_LES_TOT: 'Les begonnen' kreeg 'apparaat' en
    // 'binnen', en een tabblad dat nog de vorige versie draait (een tablet op school die nooit
    // herlaadt) stuurt alleen les en hervat. Die telling is nog steeds waar. Daarna mag deze
    // regel weg; tot die dag niet, zei het commentaar al (codebase, 76e review).
    $oudeLes = $naam === 'Les begonnen' && $sleutels === ['hervat', 'les'] && gmdate('Y-m-d') <= OUDE_LES_TOT;
    $oudeStem = $naam === 'Stem' && $sleutels === ['bron'] && gmdate('Y-m-d') <= OUDE_STEM_TOT;
    if ($sleutels !== $nodig && !$oudeLes && !$oudeStem) return null;
    if ($gekregen) {
        foreach ($gekregen as $k => $v) {
            if (!in_array($k, TELLINGEN[$naam], true)) return null;
            // Eerst de vaste keuzes: anders kwam een getal er bij zo'n eigenschap toch door.
            if (isset(VASTE_WAARDEN[$k]) && !in_array($v, VASTE_WAARDEN[$k], true)) {
                return null;
            } elseif (is_int($v) && $v >= 0 && $v <= 1000) {
                $props[$k] = $v;
            } elseif (is_string($v) && preg_match('/^[a-z0-9 -]{1,40}$/', $v)) {
                $props[$k] = $v;
            } else {
                return null;
            }
        }
    }

    // Van welke site iemand kwam, alleen de naam (google.com), niet het hele adres.
    $van = null;
    if (isset($in['referrer']) && is_string($in['referrer'])) {
        $host = parse_url($in['referrer'], PHP_URL_HOST);
        if (is_string($host) && preg_match('/^[a-z0-9.-]{1,80}$/i', $host)) {
            $host = strtolower(preg_replace('/^www\./i', '', $host));
            if ($host !== 'schaakmaatje.nl') $van = $host;
        }
    }

    $regel = ['u' => gmdate('H'), 'n' => $naam, 'p' => $pad];
    if ($props) $regel['e'] = $props;
    if ($van !== null) $regel['v'] = $van;
    return $regel;
}

/**
 * Waar de tellingen staan. Liefst naast de webmap, waar de webserver niets van laat zien;
 * lukt dat niet, dan in data/ hier, die met .htaccess dicht zit.
 */
function dataMap(): ?string
{
    foreach ([dirname(__DIR__, 2) . '/teller-data', __DIR__ . '/data'] as $map) {
        if (!is_dir($map)) @mkdir($map, 0700, true);
        if (is_dir($map) && is_writable($map)) return $map;
    }
    return null;
}

function bewaar(array $regel): bool
{
    $map = dataMap();
    if ($map === null) return false;
    noteerVersie($map);
    $bestand = $map . '/dag-' . gmdate('Y-m-d') . '.ndjson';
    if (is_file($bestand) && filesize($bestand) > MAX_DAG) return false;
    if (mt_rand(1, 500) === 1) ruimOp($map);
    return file_put_contents($bestand, json_encode($regel) . "\n", FILE_APPEND | LOCK_EX) !== false;
}

/**
 * Het toestel, alleen als dagtotaal ("les af|tablet|ios|app" => 12) en niet als losse regel.
 * Een regel in het dagbestand staat vlak onder "Les af" van hetzelfde kind, en dan ligt het
 * toestel naast de les. Hier is geen uur, geen scherm en geen volgorde (88e review).
 */
function bewaarToestel(array $e): bool
{
    $map = dataMap();
    if ($map === null) return false;
    $f = fopen($map . '/toestel-' . gmdate('Y-m-d') . '.json', 'c+');
    if ($f === false) return false;
    flock($f, LOCK_EX);
    $tel = json_decode((string) stream_get_contents($f), true);
    if (!is_array($tel)) $tel = [];
    $k = $e['moment'] . '|' . $e['toestel'] . '|' . $e['systeem'] . '|' . $e['open'];
    $tel[$k] = ($tel[$k] ?? 0) + 1;
    // Op sleutel, anders verraadt de volgorde nog wie er het eerst was.
    ksort($tel);
    ftruncate($f, 0);
    rewind($f);
    $ok = fwrite($f, json_encode($tel)) !== false;
    fclose($f);
    return $ok;
}

/** De dagtotalen van de toestellen vanaf $start, en de eerste dag waarop er geteld werd. */
function toestellen(string $start): array
{
    $uit = ['toestel' => [], 'systeem' => [], 'open' => []];
    $map = dataMap();
    $bestanden = $map === null ? [] : (glob($map . '/toestel-*.json') ?: []);
    sort($bestanden);
    foreach ($bestanden as $bestand) {
        if (substr(basename($bestand), 8, 10) < $start) continue;
        foreach (json_decode((string) file_get_contents($bestand), true) ?: [] as $k => $n) {
            [$moment, $toestel, $systeem, $open] = explode('|', $k);
            foreach (['toestel' => $toestel, 'systeem' => $systeem, 'open' => $open] as $soort => $w) {
                $uit[$soort][$w] = $uit[$soort][$w] ?? ['bezoek' => 0, 'eerste opgave' => 0, 'les af' => 0];
                $uit[$soort][$w][$moment] += (int) $n;
            }
        }
    }
    return [$uit, $bestanden ? substr(basename($bestanden[0]), 8, 10) : null];
}

/**
 * Wanneer stond er een nieuwe versie van de app online? De build stempelt sw.js met een
 * versienaam (schaakmaatje-2026-12-11-2025). De eerste telling die binnenkomt nadat die
 * naam veranderd is, noteert de dag. Zo zet het dashboard een streepje bij elke release,
 * zonder dat iemand een datum hoeft bij te houden (fase 4, december 2026). Gaat over de
 * site, niet over een bezoeker: alleen de dag en de versienaam.
 */
const VERSIES = 'versies.txt';

function huidigeVersie(): ?string
{
    $sw = dirname(__DIR__) . '/sw.js';
    if (!is_file($sw)) return null;
    $kop = (string) file_get_contents($sw, false, null, 0, 4096);
    return preg_match("#const CACHE = '(schaakmaatje-[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4})'#", $kop, $m) ? $m[1] : null;
}

/**
 * Komen er vlak na een uitrol twee tellingen tegelijk binnen, dan kunnen ze allebei een regel
 * schrijven. Dat is onschuldig: versies() sleutelt op de dag. Bouw hier dus geen slot omheen.
 * Het bestand groeit met één regel per uitrol; het helemaal lezen kost niets.
 */
function noteerVersie(string $map): void
{
    $versie = huidigeVersie();
    if ($versie === null) return;
    $bestand = $map . '/' . VERSIES;
    $regels = is_file($bestand) ? (file($bestand, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: []) : [];
    $laatste = $regels ? explode(' ', (string) end($regels)) : [];
    if (($laatste[1] ?? '') === $versie) return;
    file_put_contents($bestand, gmdate('Y-m-d') . ' ' . $versie . "\n", FILE_APPEND | LOCK_EX);
}

/** De releases: dag => versienaam, oudste eerst. */
function versies(): array
{
    $map = dataMap();
    if ($map === null || !is_file($map . '/' . VERSIES)) return [];
    $uit = [];
    foreach (file($map . '/' . VERSIES, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $r) {
        $d = explode(' ', $r);
        if (count($d) === 2 && preg_match('/^\d{4}-\d{2}-\d{2}$/', $d[0])) $uit[$d[0]] = $d[1];
    }
    return $uit;
}

/**
 * Loopt de regels van de laatste $dagen dagen langs, één voor één, en geeft ze aan $doe
 * (dag, regel). Niet eerst alles inlezen: met volle dagbestanden liep het geheugen vol
 * en gaf het dashboard een witte pagina.
 */
function loopDagen(int $dagen, callable $doe, ?int $nu = null): void
{
    $map = dataMap();
    $nu = $nu ?? time();
    for ($i = $dagen - 1; $i >= 0; $i--) {
        $dag = gmdate('Y-m-d', $nu - $i * 86400);
        $doe($dag, null);
        if ($map === null) continue;
        $bestand = $map . '/dag-' . $dag . '.ndjson';
        if (!is_file($bestand)) continue;
        $f = fopen($bestand, 'r');
        if ($f === false) continue;
        while (($r = fgets($f, 4096)) !== false) {
            $d = json_decode($r, true);
            if (is_array($d)) $doe($dag, $d);
        }
        fclose($f);
    }
}

/** Dagbestanden ouder dan ruim een jaar opruimen. Af en toe, bij het bewaren. */
function ruimOp(string $map): void
{
    $grens = gmdate('Y-m-d', time() - 400 * 86400);
    foreach (glob($map . '/dag-*.ndjson') ?: [] as $bestand) {
        if (substr(basename($bestand), 4, 10) < $grens) @unlink($bestand);
    }
    foreach (glob($map . '/toestel-*.json') ?: [] as $bestand) {
        if (substr(basename($bestand), 8, 10) < $grens) @unlink($bestand);
    }
}

/**
 * Mislukte inlogpogingen, voor alle bezoekers samen: hoogstens 10 per uur. Een wachtwoord
 * raden met veel verzoeken tegelijk lukt dan niet meer.
 */
function pogingenOp(): bool
{
    $map = dataMap();
    if ($map === null) return true;
    $bestand = $map . '/pogingen-' . gmdate('Y-m-d-H') . '.txt';
    return is_file($bestand) && filesize($bestand) >= 10;
}

function telPoging(): void
{
    $map = dataMap();
    if ($map === null) return;
    file_put_contents($map . '/pogingen-' . gmdate('Y-m-d-H') . '.txt', 'x', FILE_APPEND | LOCK_EX);
    foreach (glob($map . '/pogingen-*.txt') ?: [] as $oud) {
        if (filemtime($oud) < time() - 7200) @unlink($oud);
    }
}

/**
 * Berichten van ouders (met e-mailadressen) niet langer dan een jaar bewaren: alles van
 * vóór de maand van elf maanden geleden gaat weg. Draait bij elk bericht en bij elk
 * bezoek aan het dashboard, zodat het ook gebeurt als er geen berichten meer komen.
 */
function ruimBerichtenOp(string $map): void
{
    $grens = gmdate('Y-m', strtotime('-11 months', strtotime(gmdate('Y-m-15'))));
    foreach (glob($map . '/berichten-????-??.ndjson') ?: [] as $oud) {
        if (substr(basename($oud), 10, 7) < $grens) @unlink($oud);
    }
}

/** De laatste berichten van ouders, nieuwste eerst (uit de afgelopen drie maanden). */
function laatsteBerichten(int $hoeveel): array
{
    $map = dataMap();
    if ($map === null) return [];
    ruimBerichtenOp($map);
    $uit = [];
    for ($i = 0; $i < 3 && count($uit) < $hoeveel; $i++) {
        $bestand = $map . '/berichten-' . gmdate('Y-m', strtotime("-$i months", strtotime(gmdate('Y-m-15')))) . '.ndjson';
        if (!is_file($bestand)) continue;
        $regels = file($bestand, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
        foreach (array_reverse($regels) as $r) {
            $d = json_decode($r, true);
            if (is_array($d)) $uit[] = $d;
            if (count($uit) >= $hoeveel) break;
        }
    }
    return $uit;
}
