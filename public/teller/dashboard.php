<?php
/**
 * Het dashboard van de teller: hoeveel er gespeeld wordt, hoe lang, en waar kinderen
 * afhaken. Alleen voor Kaj, achter een wachtwoord.
 *
 * Het wachtwoord staat niet in git. Bij het publiceren maakt de workflow er een hash van
 * (geheim TELLER_WACHTWOORD) en zet die in wachtwoord.php, dat van buiten dicht zit.
 * Het sessiekoekje hieronder is alleen voor wie inlogt, nooit voor een kind in de app.
 */
define('TELLER', true);
require __DIR__ . '/opslag.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");

$hashBestand = __DIR__ . '/wachtwoord.php';
$hash = is_file($hashBestand) ? (include $hashBestand) : '';

// Alleen een sessie als er al een is of als iemand inlogt: anders maakt elke bezoeker
// (of elk script) een sessiebestand aan. Het koekje geldt alleen voor /teller/.
session_set_cookie_params(['path' => '/teller/', 'httponly' => true, 'secure' => true, 'samesite' => 'Strict']);
session_name('teller');
if (isset($_COOKIE['teller']) || isset($_POST['wachtwoord'])) session_start();

if (isset($_POST['uit']) && session_status() === PHP_SESSION_ACTIVE) {
    $_SESSION = [];
    session_destroy();
    header('Location: dashboard.php');
    exit;
}
$teVaak = false;
if (isset($_POST['wachtwoord']) && is_string($hash) && $hash !== '') {
    $teVaak = pogingenOp();
    if (!$teVaak && password_verify((string) $_POST['wachtwoord'], $hash)) {
        session_regenerate_id(true);
        $_SESSION['binnen'] = true;
        header('Location: dashboard.php');
        exit;
    }
    if (!$teVaak) telPoging();
    sleep(2);
}

function e($s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
}

function pagina(string $titel, string $inhoud): void
{
    echo '<!doctype html><html lang="nl"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex, nofollow"><title>' . e($titel) . '</title><style>'
        . ':root{--bg:#f5f0e6;--kaart:#fffdf8;--tekst:#22201b;--zacht:#6b6357;--rand:#e3d9c6;--accent:#b45c16;--groen:#5f8a5c;--groen-tekst:#4a7247}'
        . '@media (prefers-color-scheme:dark){:root{--bg:#1a1611;--kaart:#221d16;--tekst:#f3ece0;--zacht:#b3a692;--rand:#3a3226;--accent:#e08a3c;--groen:#8fb98a;--groen-tekst:#8fb98a}}'
        // Groen als tekst is donkerder dan de balken: #5f8a5c haalde op de kaart maar 3,9:1.
        . 'a{color:var(--accent)}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}'
        . 'body{margin:0;background:var(--bg);color:var(--tekst);font:16px/1.45 system-ui,sans-serif}'
        . 'main{max-width:960px;margin:0 auto;padding:16px}h1{font-size:1.5rem;margin:8px 0 16px}'
        . 'h2{font-size:1.1rem;margin:0 0 10px}section{background:var(--kaart);border:1px solid var(--rand);border-radius:14px;padding:14px 16px;margin:0 0 14px;overflow-x:auto}'
        . '.cijfers{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px}'
        . '.cijfer b{display:block;font-size:1.7rem}.cijfer span,.zacht{color:var(--zacht);font-size:.9rem}'
        . 'table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--rand);white-space:nowrap}'
        . 'th{color:var(--zacht);font-weight:600}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}th.midden{text-align:center}'
        . 'table.lessen th,table.lessen td{padding:5px 6px}table.lessen td:first-child{white-space:normal;min-width:9em;overflow-wrap:anywhere}'
        . '.balk{height:10px;background:var(--groen);border-radius:5px;min-width:2px}.rood{background:var(--accent)}'
        . 'form.rij{display:flex;gap:8px;flex-wrap:wrap;align-items:center}button,input{font:inherit;padding:8px 12px;border-radius:10px;border:1px solid var(--rand);background:var(--kaart);color:var(--tekst)}'
        . 'button[aria-pressed=true]{border-color:var(--accent);font-weight:700}'
        // min(…, 100%): op 320 px is de kaart smaller dan 280, en dan vielen de nieuwste dagen eruit (76e review).
        . '.raster{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:18px}'
        . '.grafiek h3{font-size:.95rem;margin:0 0 6px}.grafiek svg{width:100%;height:auto;display:block;overflow:visible}'
        . '.s-balk{fill:var(--groen)}.s-dag:hover .s-balk{fill:var(--tekst)}.s-raak{fill:transparent}'
        . '.s-as{stroke:var(--zacht);stroke-width:1}.s-raster{stroke:var(--rand);stroke-width:1}'
        // Een rand in de kaartkleur om de getallen: de stippellijn van een versie liep er dwars door (76e review).
        . '.s-tekst{fill:var(--zacht);font-size:11px}.s-waarde{fill:var(--tekst);font-size:11px;font-weight:600;paint-order:stroke;stroke:var(--kaart);stroke-width:3px;stroke-linejoin:round}'
        . '.s-lijn{fill:none;stroke:var(--groen);stroke-width:2;stroke-linejoin:round}'
        // Niet te raken: de dag eronder draagt "nieuwe versie online" in zijn title (76e review).
        . '.s-versie{stroke:var(--accent);stroke-width:2;stroke-dasharray:3 3;opacity:.8;pointer-events:none}'
        . '.s-stip{fill:var(--groen);stroke:var(--kaart);stroke-width:2}.s-dag:hover .s-stip{fill:var(--tekst)}'
        . 'details{margin-top:12px}summary{cursor:pointer}'
        . 'ol.bevindingen{margin:0;padding-left:1.4em}ol.bevindingen li{margin:0 0 12px;line-height:1.45;max-width:75ch}'
        . '.label{display:inline-block;font-size:.8rem;font-weight:700;padding:1px 8px;border-radius:8px;background:var(--rand);border:1px solid var(--zacht);margin-right:4px}'
        . '.schuif{overflow-x:auto;max-width:100%}td.breek{white-space:normal;overflow-wrap:anywhere;min-width:7em}h3.klein{font-size:.95rem;margin:14px 0 6px}'
        . '.kernen{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}'
        . '.kern{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid var(--rand);border-radius:12px}'
        . '.kern b{font-size:1.8rem;line-height:1.1}.kern-label{font-weight:600}.kern-uitleg{font-size:.85rem;margin-top:4px}'
        . '.pijl{font-size:.85rem;font-weight:600;color:var(--zacht)}.pijl.beter{color:var(--groen-tekst)}.pijl.slechter{color:var(--accent)}'
        . '.inhoud{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 8px}.inhoud a{color:var(--tekst);text-decoration:none;border:1px solid var(--rand);border-radius:20px;padding:6px 12px;font-size:.9rem}'
        . '.inhoud a:hover,.inhoud a:focus-visible{border-color:var(--accent)}'
        . '.hoofdstuk{margin:26px 0 10px;padding:0 4px}.hoofdstuk h2{font-size:1.3rem;margin:0 0 2px}.hoofdstuk p{margin:0}'
        . 'section.klap summary{cursor:pointer;list-style-position:inside}section.klap summary h2{display:inline;font-size:1.05rem}'
        . 'section.klap details{margin:0}section.klap details[open] summary{margin-bottom:10px}'
        . '.legenda{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:.9rem;margin:8px 0 12px}.legenda dt{font-weight:600}.legenda dd{margin:0;color:var(--zacht)}'
        . 'td.goed{color:var(--groen-tekst);font-weight:700}td.matig{font-weight:700}td.slecht{color:var(--accent);font-weight:700}'
        . 'td.heet1{background:color-mix(in srgb,var(--accent) 18%,transparent)}td.heet2{background:color-mix(in srgb,var(--accent) 26%,transparent)}'
        . 'td.heet3{background:color-mix(in srgb,var(--accent) 42%,transparent);font-weight:700}'
        // De lesnaam blijft staan als de tabel op een telefoon opzij schuift (layout, 65e review).
        . 'table.lessen td:first-child,table.lessen th:first-child{position:sticky;left:0;background:var(--kaart);z-index:1}'
        . 'h3.kop{font-size:1.1rem;margin:0 0 10px}section.klap summary h3.kop{display:inline;font-size:1.05rem}'
        . '@media (max-width:600px){.mob-weg{display:none}}'
        . '.bericht{border-top:1px solid var(--rand);padding:10px 0}.bericht a{color:var(--accent)}'
        . '</style></head><body><main>' . $inhoud . '</main></body></html>';
}

if (!is_string($hash) || $hash === '') {
    pagina('Teller', '<h1>Teller</h1><section><p>Er is nog geen wachtwoord ingesteld. Zet in GitHub het geheim '
        . '<code>TELLER_WACHTWOORD</code> en publiceer opnieuw.</p></section>');
    exit;
}
if (empty($_SESSION['binnen'])) {
    pagina('Teller', '<h1>Teller van Schaakmaatje</h1><section>'
        . ($teVaak ? '<p>Te veel mislukte pogingen dit uur. Probeer het straks opnieuw.</p>' : '')
        . '<form method="post" class="rij">'
        . '<label for="w">Wachtwoord</label><input id="w" type="password" name="wachtwoord" autocomplete="current-password" autofocus>'
        . '<button type="submit">Inloggen</button></form></section>');
    exit;
}

/* ---------- tellen ---------- */

/**
 * Vanaf deze dag tellen zoekmachines niet meer mee (index.php weigert ze). Eerdere dagen
 * laat het dashboard weg: daarin opende Googlebot elke les uit de sitemap één keer, en dat
 * drukte "Af %" en "lessen afgemaakt" nog weken. De dagbestanden blijven gewoon bestaan.
 */
const SCHOON_VANAF = '2026-10-23';

/**
 * Vanaf deze dag stuurt de app 'Eerste opgave'. Af % (af gedeeld door speelde) telt alleen
 * "af" van vanaf deze dag, anders deelt hij oude "af" door nieuwe "speelde" en komt hij te hoog uit.
 */
const SPEELDE_VANAF = '2026-10-24';

/** Vanaf deze dag stuurt de app 'Stem', 'Uitleg' en 'Geluid'. Daarvóór zijn die tellingen leeg, niet nul. */
const STEM_VANAF = '2026-11-17';

/** Vanaf deze dag stuurt de app 'Terugblik' ("Wat zag Pip?" na een partij). Daarvóór leeg, niet nul. */
const TERUGBLIK_VANAF = '2026-11-19';
/** Vanaf deze dag stuurt de app 'Regel naar les'. Daarvóór leeg, niet nul. */
const REGEL_NAAR_LES_VANAF = '2026-11-23';
/** Vanaf deze dag stuurt de app 'Toestel'. Daarvóór leeg, niet nul. */
const TOESTEL_VANAF = '2026-12-31';
/**
 * De eerste versie gebouwd op of na deze dag kent Global Privacy Control (fase 4): vanaf
 * die versie tellen zulke browsers niet mee. Het dashboard zegt dat onder de lijnen.
 */
const GPC_VANAF = '2026-12-12';

$periode = isset($_GET['dagen']) ? (int) $_GET['dagen'] : 30;
if (!in_array($periode, [7, 30, 90], true)) $periode = 30;

$totaal = ['Bezoek' => 0, 'pageview' => 0, 'Profiel gemaakt' => 0, 'Les begonnen' => 0, 'Les af' => 0, 'Partij' => 0, 'Minispel rondje' => 0];
$lessen = [];
$duur = [];
$geoefend = [];
$partijen = [];
/** Knoppen die iets doen maar geen les zijn: "Wat zag Pip?", delen, het paard op de startpagina. */
$knoppen = ['Terugblik' => [], 'Gedeeld' => [], 'Held naar les' => 0, 'Regel naar les' => []];
$spellen = [];
/** Waar wordt op gespeeld: per indeling en waarde, hoe vaak elk moment. */
$toestellen = ['toestel' => [], 'systeem' => [], 'open' => []];
$lastig = [];
$binnenkomst = [];
$profielNa = [];
$schermen = [];
$verwijzers = [];
$uren = array_fill(0, 24, 0);
/** Pips stem: hoe hij klonk, hoe de uitleg afliep, wie het geluid aan- of uitzette. */
$stemBron = [];
$stemKeuze = [];
$uitleg = [];
$geluid = [];
/** Per dag de cijfers voor het verloop. */
$dagen = [];
$leeg = ['bezoek' => 0, 'terug' => 0, 'bekend' => 0, 'nieuw' => 0, 'lesNieuw' => 0, 'begonnen' => 0, 'speelde' => 0, 'af' => 0, 'afGemeten' => 0, 'partij' => 0, 'rondje' => 0, 'stukken' => 0, 'lang' => 0];

/**
 * De periode ervóór, even lang, voor de pijltjes in "In het kort". Alleen een paar losse
 * aantallen; de rest van het dashboard gaat over de gekozen periode.
 */
// Eén moment voor de hele pagina: anders schuift de grens over middernacht UTC heen.
$nu = time();
$start = gmdate('Y-m-d', $nu - ($periode - 1) * 86400);
/** Wanneer er een nieuwe versie online kwam (zie noteerVersie in opslag.php). */
$versies = versies();
/**
 * Pijltjes alleen als de vorige periode helemaal na de opschoning valt: anders telt hij
 * maar een paar dagen mee en staat er "↑ 650%" (codebase, 65e review).
 */
$vergelijkbaar = gmdate('Y-m-d', $nu - (2 * $periode - 1) * 86400) >= max(SCHOON_VANAF, SPEELDE_VANAF);
$vorig = ['bezoek' => 0, 'terug' => 0, 'bekend' => 0, 'nieuw' => 0, 'lesNieuw' => 0, 'af' => 0, 'speelde' => 0, 'afGemeten' => 0, 'apparaat' => false];

loopDagen($periode * 2, function (string $dag, ?array $r) use (
    &$totaal, &$lessen, &$duur, &$geoefend, &$partijen, &$spellen, &$lastig, &$binnenkomst, &$profielNa, &$schermen, &$verwijzers, &$uren,
    &$dagen, $leeg, &$stemBron, &$stemKeuze, &$uitleg, &$geluid, $start, &$vorig, &$knoppen, &$toestellen
) {
    if ($dag < $start) {
        if ($r === null || $dag < SCHOON_VANAF) return;
        $n = $r['n'] ?? '';
        if ($n === 'Bezoek') {
            $vorig['bezoek']++;
            $k = $r['e']['geoefend'] ?? '?';
            if (!in_array($k, ['nog niet', '1 dag', '?'], true)) $vorig['terug']++;
            if (!in_array($k, ['nog niet', '?'], true)) $vorig['bekend']++;
            if ($k === 'nog niet') $vorig['nieuw']++;
        } elseif ($n === 'Les af') {
            $vorig['af']++;
            if ($dag >= SPEELDE_VANAF) $vorig['afGemeten']++;
        } elseif ($n === 'Eerste opgave') {
            $vorig['speelde']++;
        } elseif ($n === 'Les begonnen' && isset($r['e']['apparaat'])) {
            // In de vorige periode al 'apparaat': dan stond de nieuwe versie live vóór deze periode.
            $vorig['apparaat'] = true;
            if ($r['e']['apparaat'] === 'nieuw' && ($r['e']['hervat'] ?? 'nee') !== 'ja') $vorig['lesNieuw']++;
        }
        return;
    }
    if ($r === null) {
        $dagen[$dag] = $leeg;
        return;
    }
    if ($dag < SCHOON_VANAF) return;
    $n = $r['n'] ?? '';
    $e = $r['e'] ?? [];
    if (isset($totaal[$n])) $totaal[$n]++;
    switch ($n) {
        case 'Bezoek':
            $uren[(int) ($r['u'] ?? 0)]++;
            $k = $e['geoefend'] ?? '?';
            $geoefend[$k] = ($geoefend[$k] ?? 0) + 1;
            $dagen[$dag]['bezoek']++;
            if (!in_array($k, ['nog niet', '1 dag', '?'], true)) $dagen[$dag]['terug']++;
            // De noemer van "komt terug": bezoeken op een apparaat waarop al geoefend is. Eerst
            // waren dat alle bezoeken, en dan zakte de lijn zodra er meer nieuwe bezoekers kwamen,
            // ook als er precies evenveel terugkwamen (conversie, 76e review).
            if (!in_array($k, ['nog niet', '?'], true)) $dagen[$dag]['bekend']++;
            if ($k === 'nog niet') $dagen[$dag]['nieuw']++;
            // Waar komt een nieuw apparaat binnen? Het pad van het eerste scherm, in groepen.
            if ($k === 'nog niet') {
                $p = $r['p'] ?? '';
                $groep = $p === '/' ? 'startpagina' : (preg_match('#^/(les|schaakregels|schaakclub|over|sitemap|lessen|scholen|artikelen|privacy|over-schaakmaatje|contact)/#', $p, $m) ? $m[1] : 'overig');
                $binnenkomst[$groep] = ($binnenkomst[$groep] ?? 0) + 1;
            }
            break;
        case 'pageview':
            $p = $r['p'] ?? '?';
            $schermen[$p] = ($schermen[$p] ?? 0) + 1;
            if (isset($r['v'])) $verwijzers[$r['v']] = ($verwijzers[$r['v']] ?? 0) + 1;
            break;
        case 'Speelduur':
            $k = $e['duur'] ?? '?';
            $duur[$k] = ($duur[$k] ?? 0) + 1;
            $dagen[$dag]['stukken']++;
            if (in_array($k, ['5 tot 15 min', '15 tot 30 min', '30 min of meer'], true)) $dagen[$dag]['lang']++;
            break;
        case 'Profiel gemaakt':
            $k = $e['na'] ?? '?';
            $profielNa[$k] = ($profielNa[$k] ?? 0) + 1;
            break;
        case 'Les begonnen':
        case 'Les af':
        case 'Les gestopt':
        case 'Eerste opgave':
            $id = $e['les'] ?? '?';
            // nieuwApp/binnen: sinds november 2026 stuurt 'Les begonnen' of het apparaat nieuw was en
            // of de les het eerste scherm van het bezoek was. 'gemeten' telt hoeveel starts dat al meesturen.
            $l = $lessen[$id] ?? ['nieuw' => 0, 'hervat' => 0, 'speelde' => 0, 'af' => 0, 'afGemeten' => 0, 'sterren' => 0, 'gestopt' => [],
                'gemeten' => 0, 'nieuwApp' => 0, 'binnenNieuw' => 0];
            if ($n === 'Eerste opgave') {
                $l['speelde']++;
                $dagen[$dag]['speelde']++;
            } elseif ($n === 'Les begonnen') {
                $nieuw = ($e['hervat'] ?? 'nee') !== 'ja';
                $l[$nieuw ? 'nieuw' : 'hervat']++;
                if ($nieuw && isset($e['apparaat'])) {
                    $l['gemeten']++;
                    if ($e['apparaat'] === 'nieuw') {
                        $l['nieuwApp']++;
                        $dagen[$dag]['lesNieuw']++;
                    }
                    // Direct binnen op een nieuw apparaat: vaak een kijker. Op een bekend apparaat is
                    // "direct binnen" meestal een tabblad dat opnieuw laadde, geen kijker.
                    if (($e['binnen'] ?? '') === 'ja' && $e['apparaat'] === 'nieuw') $l['binnenNieuw']++;
                }
                if ($nieuw) $dagen[$dag]['begonnen']++;
            } elseif ($n === 'Les af') {
                $l['af']++;
                if ($dag >= SPEELDE_VANAF) {
                    $l['afGemeten']++;
                    $dagen[$dag]['afGemeten']++;
                }
                $dagen[$dag]['af']++;
                $l['sterren'] += (int) ($e['sterren'] ?? 0);
            } else {
                $f = $e['fase'] ?? '?';
                $l['gestopt'][$f] = ($l['gestopt'][$f] ?? 0) + 1;
            }
            $lessen[$id] = $l;
            break;
        case 'Partij':
            $t = $e['tegen'] ?? '?';
            $u = $e['uitslag'] ?? '?';
            $partijen[$t][$u] = ($partijen[$t][$u] ?? 0) + 1;
            $dagen[$dag]['partij']++;
            break;
        case 'Minispel rondje':
            $s = $e['spel'] ?? '?';
            $spellen[$s] = ($spellen[$s] ?? 0) + 1;
            $dagen[$dag]['rondje']++;
            break;
        case 'Stem':
            $k = $e['bron'] ?? '?';
            $stemBron[$k] = ($stemBron[$k] ?? 0) + 1;
            // De ingestelde stem, niet wat er klonk: ontbreekt een zin bij Berend, dan klinkt Pip.
            // Pas sinds 19 december 2026; oudere bezoeken hebben geen stemkeuze en tellen hier niet.
            if (isset($e['stemkeuze'])) $stemKeuze[$e['stemkeuze']] = ($stemKeuze[$e['stemkeuze']] ?? 0) + 1;
            break;
        case 'Uitleg':
            $id = $e['les'] ?? '?';
            $u = $uitleg[$id] ?? ['verder' => 0, 'weg' => 0, 'aan' => ['verder' => 0, 'weg' => 0], 'uit' => ['verder' => 0, 'weg' => 0],
                'door' => ['geen' => 0, 'soms' => 0, 'meestal' => 0], 'wegZin' => []];
            $einde = ($e['einde'] ?? '') === 'weg' ? 'weg' : 'verder';
            $stem = ($e['stem'] ?? '') === 'uit' ? 'uit' : 'aan';
            $z = (int) ($e['zin'] ?? 0);
            $u[$einde]++;
            // Weg bij zin 1 = nooit op Verder getikt: vaak kijkers, en Pip was vaak nog niet
            // te horen (geluid wacht op de eerste tik). Buiten de vergelijking aan/uit.
            if ($einde === 'verder' || $z >= 2) $u[$stem][$einde]++;
            // Doortikken alleen bij een uitgespeelde uitleg, en alleen als Pip hoorbaar praatte:
            // wie bij zin 1 weggaat, tikte nooit en hoort niet onder "luisterde uit".
            if ($stem === 'aan' && $einde === 'verder') {
                $d = $e['doorgetikt'] ?? 'geen';
                if (isset($u['door'][$d])) $u['door'][$d]++;
            }
            if ($einde === 'weg') {
                $u['wegZin'][$z] = ($u['wegZin'][$z] ?? 0) + 1;
            }
            $uitleg[$id] = $u;
            break;
        case 'Geluid':
            $door = ($e['door'] ?? '') === 'ouder' ? 'ouder' : 'kind';
            $aan = ($e['aan'] ?? '') === 'ja' ? 'aan' : 'uit';
            $geluid[$door][$aan] = ($geluid[$door][$aan] ?? 0) + 1;
            $geluid[$door]['pad'][$r['p'] ?? '?'] = ($geluid[$door]['pad'][$r['p'] ?? '?'] ?? 0) + 1;
            break;
        case 'Terugblik':
            $s = ($e['soort'] ?? '') === 'mooi' ? 'mooi' : 'gemist';
            $knoppen['Terugblik'][$s] = ($knoppen['Terugblik'][$s] ?? 0) + 1;
            break;
        case 'Gedeeld':
            $w = (string) ($e['waar'] ?? '?') . ' · ' . (string) ($e['hoe'] ?? '?');
            $knoppen['Gedeeld'][$w] = ($knoppen['Gedeeld'][$w] ?? 0) + 1;
            break;
        case 'Held naar les':
            $knoppen['Held naar les']++;
            break;
        case 'Regel naar les':
            $o = (string) ($e['onderwerp'] ?? '?');
            $k = $knoppen['Regel naar les'][$o] ?? ['alle' => 0, 'nieuw' => 0];
            $k['alle']++;
            if (($e['apparaat'] ?? '') === 'nieuw') $k['nieuw']++;
            $knoppen['Regel naar les'][$o] = $k;
            break;
        case 'Toestel':
            $m = (string) ($e['moment'] ?? '');
            foreach (array_keys($toestellen) as $soort) {
                $k = (string) ($e[$soort] ?? '?');
                $t = $toestellen[$soort][$k] ?? ['bezoek' => 0, 'eerste opgave' => 0, 'les af' => 0];
                if (isset($t[$m])) $t[$m]++;
                $toestellen[$soort][$k] = $t;
            }
            break;
        case 'Opgave lastig':
            $sleutel = ($e['les'] ?? '?') . '|' . ($e['opgave'] ?? '?');
            $hulp = ($e['hulp'] ?? '') === 'hint' ? 'hint' : 'missers';
            $o = $lastig[$sleutel] ?? ['hint' => 0, 'missers' => 0];
            $o[$hulp]++;
            $lastig[$sleutel] = $o;
            break;
    }
}, $nu);

/** Lessen in de volgorde van de app, als lessen.json er is (gemaakt bij het bouwen). */
$volgorde = [];
$titels = [];
/** Per les het wereldnummer en de leeftijd van de doelgroep (sinds 2026-11-17 in lessen.json). */
$lesInfo = [];
$lijst = @json_decode((string) @file_get_contents(__DIR__ . '/lessen.json'), true);
if (is_array($lijst)) {
    foreach ($lijst as $i => $les) {
        if (!isset($les['id'])) continue;
        $volgorde[$les['id']] = $i;
        $titels[$les['id']] = ($les['wereld'] ?? '') . ' · ' . ($les['titel'] ?? '');
        $lesInfo[$les['id']] = ['nr' => isset($les['nr']) ? (int) $les['nr'] : null, 'leeftijd' => isset($les['leeftijd']) ? (int) $les['leeftijd'] : null];
    }
}
uksort($lessen, function ($a, $b) use ($volgorde) {
    return ($volgorde[$a] ?? 9999) <=> ($volgorde[$b] ?? 9999) ?: strcmp($a, $b);
});

function balk(int $n, int $max, bool $rood = false): string
{
    // Een deel van min(160px, 22vw): op een telefoon liep een balk van 160 px de kaart uit.
    $f = $max > 0 ? max(0.01, round($n / $max, 3)) : 0;
    return '<div class="balk' . ($rood ? ' rood' : '') . '" style="width:calc(min(160px, 22vw) * ' . $f . ')"></div>';
}

function verdeling(string $titel, array $tellen, array $volgorde, string $uitleg): string
{
    $max = $tellen ? max($tellen) : 0;
    $som = array_sum($tellen);
    $rijen = '';
    $sleutels = array_unique(array_merge(array_intersect($volgorde, array_keys($tellen)), array_keys($tellen)));
    foreach ($sleutels as $k) {
        $n = $tellen[$k];
        $rijen .= '<tr><td>' . e($k) . '</td><td class="n">' . $n . '</td><td class="n">'
            . ($som ? round($n / $som * 100) : 0) . '%</td><td>' . balk($n, $max) . '</td></tr>';
    }
    return '<section><h2>' . e($titel) . '</h2><p class="zacht">' . e($uitleg) . '</p>'
        . ($rijen ? '<table>' . $rijen . '</table>' : '<p class="zacht">Nog niets.</p>') . '</section>';
}

function top(string $titel, array $tellen, int $hoeveel, string $leeg): string
{
    arsort($tellen);
    $tellen = array_slice($tellen, 0, $hoeveel, true);
    $max = $tellen ? max($tellen) : 0;
    $rijen = '';
    foreach ($tellen as $k => $n) {
        $rijen .= '<tr><td>' . e($k) . '</td><td class="n">' . $n . '</td><td>' . balk($n, $max) . '</td></tr>';
    }
    return '<section><h2>' . e($titel) . '</h2>' . ($rijen ? '<table>' . $rijen . '</table>' : '<p class="zacht">' . e($leeg) . '</p>') . '</section>';
}

/**
 * Een staafdiagram per dag als SVG, zonder script (de CSP staat er geen toe). Wie over
 * een dag beweegt, ziet datum en aantal: het hele dagvak is het raakvlak, niet alleen
 * de staaf, want een dag met 1 bezoek is anders bijna niet te raken.
 */
function staven(string $titel, array $reeks, array $versies = []): string
{
    // Ongeveer op ware grootte (een kolom is zo'n 300 px), anders krimpt de tekst mee.
    $b = 320;
    $hoog = 130;
    $boven = 16;
    $onder = 20;
    $n = max(1, count($reeks));
    $max = max(1, max($reeks ?: [0]));
    $vak = $b / $n;
    $breed = max(1.0, $vak - 1); // lucht tussen de staven
    $svg = '';
    $i = 0;
    foreach ($reeks as $dag => $waarde) {
        $x = $i * $vak;
        $hh = $waarde / $max * ($hoog - $boven - $onder);
        $y = $hoog - $onder - $hh;
        $svg .= '<g class="s-dag"><title>' . e($dag) . ': ' . $waarde . (isset($versies[$dag]) ? ' · nieuwe versie online' : '') . '</title>'
            . '<rect class="s-raak" x="' . round($x, 1) . '" y="0" width="' . round($vak, 1) . '" height="' . ($hoog - $onder) . '"/>'
            . ($waarde ? '<rect class="s-balk" x="' . round($x + 1, 1) . '" y="' . round($y, 1) . '" width="' . round($breed, 1)
                . '" height="' . round($hh, 1) . '" rx="' . min(2, $breed / 2) . '"/>' : '')
            . '</g>';
        $i++;
    }
    // Een streepje op de dag dat er een nieuwe versie online kwam.
    $i = 0;
    foreach ($reeks as $dag => $_) {
        if (isset($versies[$dag])) {
            $x = round($i * $vak, 1);
            $svg .= '<g><line class="s-versie" x1="' . $x . '" x2="' . $x . '" y1="' . $boven . '" y2="' . ($hoog - $onder) . '"/></g>';
        }
        $i++;
    }
    $dagenLijst = array_keys($reeks);
    $svg .= '<line class="s-as" x1="0" x2="' . $b . '" y1="' . ($hoog - $onder) . '" y2="' . ($hoog - $onder) . '"/>'
        . '<text class="s-tekst" x="0" y="' . ($hoog - 4) . '">' . e(substr((string) reset($dagenLijst), 5)) . '</text>'
        . '<text class="s-tekst" x="' . $b . '" y="' . ($hoog - 4) . '" text-anchor="end">' . e(substr((string) end($dagenLijst), 5)) . '</text>'
        . '<text class="s-tekst" x="0" y="11">hoogste: ' . $max . '</text>';
    $som = array_sum($reeks);
    return '<div class="grafiek"><h3>' . e($titel) . ' <span class="zacht">' . $som . ' in totaal</span></h3>'
        . '<svg viewBox="0 0 ' . $b . ' ' . $hoog . '" role="img" aria-label="' . e($titel) . ' per dag">' . $svg . '</svg></div>';
}

/**
 * Een percentage per week (of per dag bij 7 dagen) als lijn met punten. Elk punt draagt
 * zijn waarde: het zijn er hooguit dertien, en het getal is waar het om gaat.
 */
function lijn(string $titel, array $punten, string $uitleg, array $versies = []): string
{
    $b = 320;
    $hoog = 150;
    $boven = 22;
    $onder = 20;
    $links = 34;
    $rechts = 22;
    $geldig = array_filter($punten, function ($p) { return $p['pct'] !== null; });
    if (!$geldig) {
        return '<div class="grafiek"><h3>' . e($titel) . '</h3><p class="zacht">Nog te weinig gegevens.</p></div>';
    }
    $n = count($punten);
    $stap = $n > 1 ? ($b - $links - $rechts) / ($n - 1) : 0;
    $yVan = function ($pct) use ($hoog, $boven, $onder) { return $hoog - $onder - $pct / 100 * ($hoog - $boven - $onder); };
    $svg = '';
    foreach ([0, 50, 100] as $raster) {
        $y = round($yVan($raster), 1);
        $svg .= '<line class="s-raster" x1="' . $links . '" x2="' . ($b - $rechts) . '" y1="' . $y . '" y2="' . $y . '"/>'
            . '<text class="s-tekst" x="' . ($links - 6) . '" y="' . ($y + 4) . '" text-anchor="end">' . $raster . '%</text>';
    }
    $pad = '';
    $stippen = '';
    $i = 0;
    foreach ($punten as $p) {
        $x = round($links + $i * $stap, 1);
        // Kwam er in deze week (of op deze dag) een nieuwe versie online? Dan een streepje.
        $nieuw = array_filter(array_keys($versies), function ($d) use ($p) { return $d >= $p['van'] && $d <= $p['tot']; });
        if ($nieuw) {
            $svg .= '<g><line class="s-versie" x1="' . $x . '" x2="' . $x . '" y1="' . $boven . '" y2="' . ($hoog - $onder) . '"/></g>';
        }
        if ($p['pct'] !== null) {
            $y = round($yVan($p['pct']), 1);
            $pad .= ($pad === '' ? 'M' : 'L') . $x . ' ' . $y . ' ';
            $stippen .= '<g class="s-dag"><title>' . e($p['label']) . ': ' . $p['pct'] . '% (' . $p['teller'] . ' van ' . $p['noemer'] . ')'
                . ($nieuw ? ' · nieuwe versie online' : '') . '</title>'
                . '<circle class="s-raak" cx="' . $x . '" cy="' . $y . '" r="14"/>'
                . '<circle class="s-stip" cx="' . $x . '" cy="' . $y . '" r="4"/>'
                . '<text class="s-waarde" x="' . $x . '" y="' . ($y - 9) . '" text-anchor="middle">' . $p['pct'] . '%</text></g>';
        }
        $i++;
    }
    $eerste = reset($punten);
    $laatste = end($punten);
    $svg .= '<path class="s-lijn" d="' . trim($pad) . '"/>' . $stippen
        . '<text class="s-tekst" x="' . $links . '" y="' . ($hoog - 4) . '">' . e($eerste['label']) . '</text>'
        . '<text class="s-tekst" x="' . ($b - $rechts) . '" y="' . ($hoog - 4) . '" text-anchor="end">' . e($laatste['label']) . '</text>';
    return '<div class="grafiek"><h3>' . e($titel) . '</h3><p class="zacht">' . e($uitleg) . '</p>'
        . '<svg viewBox="0 0 ' . $b . ' ' . $hoog . '" role="img" aria-label="' . e($titel) . '">' . $svg . '</svg></div>';
}

/** Onder de lijnen: welke versies er in deze periode online kwamen, in gewone woorden. */
function versieRegel(array $versies, string $start): string
{
    $hier = array_filter(array_keys($versies), function ($d) use ($start) { return $d >= $start; });
    $uit = '<p class="zacht" style="margin:10px 0 0">';
    if (!$hier) {
        $uit .= 'Geen nieuwe versie in deze periode.';
    } else {
        $uit .= 'Nieuwe versie online op ' . implode(', ', array_map(function ($d) { return '<span style="white-space:nowrap">' . e(korteDatum($d)) . '</span>'; }, $hier))
            . '. Kijk vooral naar de week erna: een verandering die dan begint, kan door die versie komen. Bewijs is het niet. '
            // Schaakmeester, 76e review: een juistere les mag "afgemaakt" laten dalen.
            . 'Werd een les in die versie juister uitgelegd, dan is een daling geen reden om terug te draaien: klopt het schaken gaat voor. '
            . 'Nieuwe lessen of een andere mix van lessen verschuiven dit getal ook; kijk per les (hoofdstuk 3) voor je iets aan een les verandert.';
    }
    $gpc = array_values(array_filter(array_keys($versies), function ($d) { return $d >= GPC_VANAF; }));
    if ($gpc) {
        $uit .= ' Sinds ' . e(korteDatum($gpc[0])) . ' tellen browsers met Global Privacy Control niet mee: een kleine daling in bezoeken is deels dat.';
    }
    return $uit . '</p>'
        // Welke rij hoort bij welke fase (conversie, 76e review). Fase 1 tot 4 gingen samen live:
        // één streepje, dus kijk per fase naar de rijen die alleen bij die fase horen.
        . '<details><summary class="zacht">Wat zegt dit over de fasen van december 2026?</summary><ul class="zacht" style="margin:8px 0 0;padding-left:1.2em">'
        . '<li><b>Fase 1, vertrouwen:</b> "Nieuw apparaat opent een les" hierboven, en bij "Van binnenkomst naar profiel" hoeveel profielen meteen of na een les als gast komen. Binnenkomst op /privacy/, /over-schaakmaatje/ en /contact/ staat bij de binnenkomst.</li>'
        . '<li><b>Fase 2, delen en terugkeer:</b> "Komt terug" hierboven, en "Gedeeld" bij hoofdstuk 4. Een gedeeld diploma linkt naar de startpagina: ontvangers komen daar binnen, en via WhatsApp of mail bij de verwijzers.</li>'
        . '<li><b>Fase 3, vindbaarheid en scholen:</b> binnenkomst op /scholen/ en /artikelen/. Die pagina\'s zijn nieuw, dus elk getal daar komt door deze fase.</li>'
        . '<li><b>Fase 4, meten:</b> de stippellijnen, en minder tellingen van browsers met Global Privacy Control.</li>'
        . '</ul></details>';
}

/** 2026-12-08 wordt "8 dec 2026": rustiger dan ISO-data achter elkaar (76e review). */
function korteDatum(string $iso): string
{
    $maanden = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    [$j, $m, $d] = array_map('intval', explode('-', $iso));
    return $d . ' ' . ($maanden[$m - 1] ?? '?') . ' ' . $j;
}

/** Dagen samenvoegen tot weken (de laatste week eindigt vandaag), of per dag bij 7 dagen. */
function perStuk(array $dagen, int $periode, string $teller, string $noemer, bool $begrens = false): array
{
    $stukken = $periode <= 7 ? array_chunk($dagen, 1, true) : array_reverse(array_chunk(array_reverse($dagen, true), 7, true));
    $uit = [];
    foreach ($stukken as $stuk) {
        $t = 0;
        $nn = 0;
        foreach ($stuk as $d) {
            $t += $d[$teller];
            $nn += $d[$noemer];
        }
        $sleutels = array_keys($stuk);
        sort($sleutels);
        $label = count($sleutels) > 1 ? 'week tot ' . substr(end($sleutels), 5) : substr($sleutels[0], 5);
        $uit[] = ['van' => $sleutels[0], 'tot' => end($sleutels), 'label' => $label, 'pct' => $nn >= 5 ? (int) min($begrens ? 100 : PHP_INT_MAX, round($t / $nn * 100)) : null, 'teller' => $t, 'noemer' => $nn];
    }
    return $uit;
}


/** Een percentage, afgerond, of null bij nul. */
function pct(int $deel, int $geheel): ?int
{
    return $geheel > 0 ? (int) round($deel / $geheel * 100) : null;
}

/** Hoe stevig een getal is: onder de 10 metingen is het een aanwijzing, geen conclusie. */
function zeker(int $n): string
{
    return $n >= 20 ? '' : ($n >= 10 ? ' (nog weinig metingen)' : ' (heel weinig metingen: een aanwijzing)');
}

/** De uitleg-tellingen van alle lessen opgeteld. Eén keer, voor de bevindingen én de sectie Pips stem. */
function somUitleg(array $uitleg): array
{
    $som = ['aan' => ['verder' => 0, 'weg' => 0], 'uit' => ['verder' => 0, 'weg' => 0],
        'door' => ['geen' => 0, 'soms' => 0, 'meestal' => 0], 'voorTik' => 0, 'later' => 0];
    foreach ($uitleg as $u) {
        foreach (['aan', 'uit'] as $st) foreach (['verder', 'weg'] as $ei) $som[$st][$ei] += $u[$st][$ei];
        foreach ($som['door'] as $k => $_) $som['door'][$k] += $u['door'][$k];
        foreach ($u['wegZin'] as $z => $n) $som[$z <= 1 ? 'voorTik' : 'later'] += $n;
    }
    return $som;
}

/** Vastlopen in de eerste opgave van meedoen of zelf, als deel van hoe vaak de les begon. */
function vastInBegin(string $id, array $lessen, array $lastig): ?int
{
    $begon = isset($lessen[$id]) ? $lessen[$id]['nieuw'] + $lessen[$id]['hervat'] : 0;
    if ($begon < 4) return null;
    $vast = 0;
    foreach (['meedoen-1', 'zelf-1'] as $o) {
        if (isset($lastig[$id . '|' . $o])) $vast = max($vast, $lastig[$id . '|' . $o]['hint'], $lastig[$id . '|' . $o]['missers']);
    }
    return pct($vast, $begon);
}

/** Dit staat onder elk advies dat iets aan de uitleg verandert (schaakmeester, 64e review). */
const NIET_SCHRAPPEN = 'Schrap geen regel of uitzondering: de laatste zin draagt vaak de grens van de regel ("Maar nooit schuin."). '
    . 'Kort alleen begroeting en overgangszinnen in, of verplaats een zin naar meedoen, waar het kind het ziet gebeuren. '
    . 'Controleer daarna of het vastlopen in deze les niet stijgt.';

/**
 * De conclusies bovenaan: wat valt op, en wat zou je eraan kunnen doen. Regels, geen
 * magie: elke bevinding noemt de getallen waar ze op rust, zodat je zelf kunt wegen.
 *
 * Prioriteit = hoe vaak het voorkwam (keer weg, keer vastgelopen, keer robotstem), zonder
 * vermenigvuldigers: een grove volgorde, geen telling van kinderen. De adviezen duwen met
 * opzet niet alleen naar korter en sneller (vierenzestigste review): uitleg schrappen kan
 * een regel laten verdwijnen, en een hoger tempo raakt de kleuters.
 *
 * @return array<int, array{gewicht:int, soort:string, wat:string, doe:string}>
 */
function bevindingen(array $lessen, array $titels, array $lesInfo, array $volgorde, array $lastig, array $stemBron,
    array $uitleg, array $somUitleg, array $geluid, int $zonderDag, array $binnenkomst, int $bezoeken, bool $apparaatMeet = false): array
{
    $uit = [];
    $naam = function (string $id) use ($titels) { return $titels[$id] ?? $id; };

    // 1. Opent de les wel, speelt niet: weg in de uitleg, vóór de eerste opgave.
    foreach ($lessen as $id => $l) {
        $open = $l['nieuw'];
        $speelde = $l['speelde'] ?? 0;
        $kijken = $l['gestopt']['kijken'] ?? 0;
        if ($open < 5 || $kijken < 3) continue;
        $p = (int) pct($kijken, $open);
        if ($p < 30) continue;
        $u = $uitleg[$id] ?? null;
        $voorTik = $u['wegZin'][1] ?? 0;
        $later = $u ? array_sum($u['wegZin']) - $voorTik : 0;
        $extra = $u && ($voorTik + $later) > 0
            ? ' Van wie wegging tijdens de uitleg: ' . $voorTik . ' zonder één tik (bij zin 1), ' . $later . ' later (zin 2 of verder).'
            : '';
        $eerste = ($volgorde[$id] ?? 99) === 0;
        // Direct op deze les binnengekomen op een nieuw apparaat (Google, een link): vaak kijkers.
        // Alleen een vermelding: zonder ID is niet te zien of juist zij in de uitleg stopten.
        $direct = $l['binnenNieuw'] ?? 0;
        if ($direct > 0) {
            $extra .= ' ' . $direct . ' van de ' . $l['gemeten'] . ' gemeten starts kwamen direct op deze les binnen, op een nieuw apparaat: '
                . 'vaak kijkers. Of juist zij in de uitleg stopten, is zonder ID niet te zien.';
        }
        $nr = $lesInfo[$id]['nr'] ?? null;
        $beginVast = vastInBegin($id, $lessen, $lastig);
        if ($nr !== null && $nr >= 9) {
            $doe = 'Vanaf wereld 9 (schaak, mat, rokade) is de uitleg zwaarder en is afhaken daar normaal. Pas niets aan zolang het niet opvallend hoger is dan bij de lessen ervoor.';
        } elseif ($beginVast !== null && $beginVast >= 30) {
            $doe = 'In de eerste opgave loopt ook ' . $beginVast . '% vast: de uitleg mist misschien iets, niet te lang. Niet inkorten; kijk of de opdracht aansluit op wat Pip vertelde.';
        } elseif ($u && $voorTik > $later) {
            $doe = 'De meesten gaan weg vóór ze één keer tikten. Dat zijn vaak ouders of bezoekers die even kijken'
                . ($eerste ? ' (alle knoppen voor ouders gaan naar deze les)' : '')
                . ', en Pip was vaak nog niet te horen. Inkorten helpt daar weinig; kijk of het eerste scherm meteen laat zien wat het kind gaat doen.';
        } else {
            $doe = ($u ? 'Kinderen gaan weg tijdens de uitleg zelf. ' : 'Nog geen gegevens per zin (komen binnen sinds ' . STEM_VANAF . '). ') . NIET_SCHRAPPEN;
        }
        $uit[] = ['gewicht' => $kijken, 'soort' => 'uitleg',
            'wat' => $naam($id) . ': van de ' . $open . ' keer dat de les openging, ging een kind ' . $kijken . ' keer (' . $p
                . '%) weg tijdens de uitleg van Pip, vóór de eerste opgave. ' . $speelde . ' keer werd er echt gespeeld.' . $extra . zeker($open),
            'doe' => $doe];
    }

    // 2. Begint te spelen, maar maakt de les niet af.
    foreach ($lessen as $id => $l) {
        $speelde = $l['speelde'] ?? 0;
        if ($speelde < 5) continue;
        $p = min(100, (int) pct($l['afGemeten'], $speelde));
        if ($p >= 75) continue;
        $fasen = $l['gestopt'];
        unset($fasen['kijken']);
        arsort($fasen);
        $waar = $fasen ? ' Meeste stops in "' . array_key_first($fasen) . '".' : '';
        $leeftijd = $lesInfo[$id]['leeftijd'] ?? null;
        $uit[] = ['gewicht' => max(0, $speelde - $l['afGemeten']), 'soort' => 'les',
            'wat' => $naam($id) . ': ' . $p . '% maakt de les af van wie begon te spelen (' . $l['afGemeten'] . ' van ' . $speelde . ').' . $waar . zeker($speelde),
            'doe' => 'Kijk in "Opgaven: waar lopen kinderen vast?" welke opgave in deze les eruit springt, en speel hem zelf als een kind '
                . ($leeftijd ? 'van ' . $leeftijd . ' jaar (de jongste doelgroep van deze wereld).' : 'uit de doelgroep van deze wereld.')];
    }

    // 3. Opgaven waar een op de drie vastloopt.
    foreach ($lastig as $sleutel => $o) {
        [$id, $opgave] = explode('|', $sleutel, 2);
        $begon = isset($lessen[$id]) ? $lessen[$id]['nieuw'] + $lessen[$id]['hervat'] : 0;
        $vast = max($o['hint'], $o['missers']);
        if ($begon < 4 || $vast < 2) continue;
        $p = min(100, (int) pct($vast, $begon));
        if ($p < 30) continue;
        $uit[] = ['gewicht' => $vast, 'soort' => 'opgave',
            'wat' => $naam($id) . ', opgave "' . preg_replace('/^([a-z]+)-(\d+)$/', '$1 $2', $opgave) . '": ' . $p . '% loopt vast ('
                . $vast . ' van ' . $begon . ', ' . ($o['missers'] >= $o['hint'] ? 'vaak mis getikt' : 'om een hint gevraagd') . ').' . zeker($begon),
            'doe' => 'Maak hem niet makkelijker door het leerpunt eruit te halen: soms is dit precies het struikelpunt dat de les wil oefenen. '
                . 'Kijk eerder of er twee begrippen tegelijk gevraagd worden, of dat de opdrachtzin iets noemt wat nog niet is uitgelegd.'];
    }

    // 4. Pips stem.
    $bronTotaal = array_sum($stemBron);
    $robot = $stemBron['apparaat'] ?? 0;
    if ($bronTotaal >= 5 && pct($robot, $bronTotaal) >= 15) {
        $uit[] = ['gewicht' => $robot, 'soort' => 'stem',
            'wat' => 'Bij ' . pct($robot, $bronTotaal) . '% van de bezoeken klonk Pip als de stem van het apparaat in plaats van de ingesproken stem (' . $robot . ' van ' . $bronTotaal . ').' . zeker($bronTotaal),
            'doe' => 'Er ontbreken opnames, of ze laden niet. Draai npm run audio:render voor nieuwe zinnen en controleer of /audio/ op de site goed geladen wordt.'];
    }
    $door = $somUitleg['door'];
    $doorTotaal = array_sum($door);
    if ($doorTotaal >= 5 && pct($door['meestal'], $doorTotaal) >= 30) {
        $uit[] = ['gewicht' => $door['meestal'], 'soort' => 'stem',
            'wat' => 'Van de uitleggen die een kind uitspeelde, tikte het in ' . pct($door['meestal'], $doorTotaal) . '% bij de meeste zinnen al op Verder terwijl Pip nog praatte ('
                . $door['meestal'] . ' van ' . $doorTotaal . ').' . zeker($doorTotaal),
            'doe' => 'Zinnen korter maken zonder een regel te schrappen, en kijken of de wijs-animatie bij de zin af is voordat het kind doortikt. '
                . 'Niet het tempo voor iedereen omhoog: kleuters (pip-modus) krijgen bewust 0,8. Oudere kinderen lezen vaak gewoon sneller dan Pip praat.'];
    }
    $aan = $somUitleg['aan']['verder'] + $somUitleg['aan']['weg'];
    $stil = $somUitleg['uit']['verder'] + $somUitleg['uit']['weg'];
    if ($aan >= 10 && $stil >= 5) {
        $pAan = (int) pct($somUitleg['aan']['weg'], $aan);
        $pUit = (int) pct($somUitleg['uit']['weg'], $stil);
        if ($pAan - $pUit >= 15) {
            $uit[] = ['gewicht' => $somUitleg['aan']['weg'], 'soort' => 'stem',
                'wat' => 'Na de eerste tik gaat met de stem aan ' . $pAan . '% weg tijdens de uitleg, met de stem uit ' . $pUit . '% (' . $aan . ' en ' . $stil
                    . ' uitleggen; wie bij zin 1 al wegging telt hier niet mee).' . zeker(min($aan, $stil)),
                'doe' => 'Dat kán op de stem wijzen: te traag, te lang, of niet de toon die kinderen leuk vinden. Maar wie de stem uit heeft, '
                    . 'is vaak ouder of heeft een ouder ernaast: een andere groep. Laat een paar kinderen luisteren en vraag het.'];
        }
    }
    // Netto uit: een kind dat met de bel speelt (uit, aan, uit) telt zo maar één keer.
    $nettoUit = max(0, ($geluid['kind']['uit'] ?? 0) - ($geluid['kind']['aan'] ?? 0)) + max(0, ($geluid['ouder']['uit'] ?? 0) - ($geluid['ouder']['aan'] ?? 0));
    if ($nettoUit >= 3 && $bezoeken > 0 && pct($nettoUit, $bezoeken) >= 5) {
        $uit[] = ['gewicht' => $nettoUit, 'soort' => 'stem',
            'wat' => 'Het geluid werd ' . $nettoUit . ' keer vaker uit- dan aangezet (' . pct($nettoUit, $bezoeken) . '% van de bezoeken). Kind met de bel: '
                . ($geluid['kind']['uit'] ?? 0) . ' uit, ' . ($geluid['kind']['aan'] ?? 0) . ' aan. Ouder: ' . ($geluid['ouder']['uit'] ?? 0) . ' uit, ' . ($geluid['ouder']['aan'] ?? 0) . ' aan.',
            'doe' => 'Zie "Pips stem" voor op welk scherm. Gebeurt het vooral in de les, dan stoort de stem daar misschien; bij ouders kan het ook de trein of de wachtkamer zijn.'];
    }

    // 5. Bezoeken zonder geoefende dag die geen enkele les openen. Bezoeken, geen apparaten:
    // wie terugkomt zonder ooit te oefenen, telt elke keer mee. Alle lessen, niet alleen de
    // eerste: wie via een schaakregelpagina in /les/paard-1/ belandt, haakte niet af.
    // Sinds 'Les begonnen' meestuurt of het apparaat nieuw was, tellen alleen die starts:
    // een kind dat al oefende en een nieuwe les opent, is geen nieuwe bezoeker die bij een les kwam.
    // Starts, geen bezoeken: één bezoek kan meer lessen openen.
    $gemeten = $apparaatMeet;
    $geopend = 0;
    foreach ($lessen as $l) $geopend += $gemeten ? ($l['nieuwApp'] ?? 0) : $l['nieuw'];
    if ($volgorde && $zonderDag >= 10 && pct($geopend, $zonderDag) < 40) {
        arsort($binnenkomst);
        $grootste = (string) array_key_first($binnenkomst);
        $uit[] = ['gewicht' => $zonderDag - $geopend, 'soort' => 'binnenkomst',
            'wat' => 'Er waren ' . $zonderDag . ' bezoeken van een apparaat waarop nog nooit geoefend was, en in dezelfde periode werd ' . $geopend
                . ' keer een les nieuw geopend' . ($gemeten ? ' op zo\'n apparaat' : '') . ' (' . pct($geopend, $zonderDag) . '%). Losse aantallen, geen gevolgde bezoekers.',
            'doe' => $grootste === 'startpagina'
                ? 'De meesten komen binnen op de startpagina: kijk of de startknop daar op een telefoon meteen in beeld staat.'
                : 'De meesten komen binnen via ' . ($grootste === 'les' ? 'een les' : ($grootste !== '' ? '/' . $grootste . '/' : 'een andere pagina'))
                    . ' (zie "Waar komt een bezoek zonder geoefende dag binnen?"): kijk of daar een duidelijke knop naar een les staat.'];
    }

    usort($uit, function ($a, $b) { return $b['gewicht'] <=> $a['gewicht']; });
    return $uit;
}

/** Een hoofdstukkop: de pagina in vijf delen, met een anker voor de inhoudsopgave. */
function hoofdstuk(string $id, string $titel, string $uitleg): string
{
    // Sluit met een merkteken: na de hoofdstukken worden de sectiekoppen h3 (zie onderaan).
    return '<div class="hoofdstuk" id="' . e($id) . '"><h2 class="hfd">' . e($titel) . '</h2 data-hfd><p class="zacht">' . e($uitleg) . '</p></div>';
}

/** Een sectie ingeklapt: de kop blijft zichtbaar, de inhoud komt bij een klik. */
function inklap(string $sectie): string
{
    $i = strpos($sectie, '<section><h2>');
    $j = strpos($sectie, '</h2>');
    if ($i !== 0 || $j === false || substr($sectie, -10) !== '</section>') return $sectie;
    return '<section class="klap"><details><summary><h2>' . substr($sectie, 13, $j - 13) . '</h2></summary>'
        . substr($sectie, $j + 5, -10) . '</details></section>';
}

/* ---------- tonen ---------- */

$h = '<h1>Teller van Schaakmaatje</h1>';
$h .= '<form method="get" class="rij" style="margin-bottom:14px">';
foreach ([7 => '7 dagen', 30 => '30 dagen', 90 => '90 dagen'] as $d => $label) {
    $h .= '<button name="dagen" value="' . $d . '" aria-pressed="' . ($d === $periode ? 'true' : 'false') . '">' . $label . '</button>';
}
$h .= '</form>';

/** Een kerncijfer met de verandering tegenover de periode ervóór. */
function kerncijfer(string $waarde, string $label, string $uitleg, ?float $nu, ?float $toen, bool $procent): string
{
    $pijl = '';
    // Een vorig percentage van 0% is wél iets om mee te vergelijken; een vorig aantal van 0 niet.
    if ($nu !== null && $toen !== null && ($procent || $toen > 0)) {
        $verschil = $procent ? round($nu - $toen) : round(($nu - $toen) / $toen * 100);
        $teken = $verschil > 0 ? '↑' : ($verschil < 0 ? '↓' : '→');
        $klasse = $verschil > 0 ? 'beter' : ($verschil < 0 ? 'slechter' : '');
        $pijl = '<span class="pijl ' . $klasse . '">' . $teken . ' ' . abs((int) $verschil) . ($procent ? ' procentpunt' : '%') . '</span>';
    }
    return '<div class="kern"><b>' . e($waarde) . '</b><span class="kern-label">' . e($label) . '</span>' . $pijl
        . '<span class="zacht kern-uitleg">' . e($uitleg) . '</span></div>';
}

$speeldeNu = array_sum(array_map(function ($d) { return $d['speelde']; }, $dagen));
$afGemetenNu = array_sum(array_map(function ($d) { return $d['afGemeten']; }, $dagen));
$terugNu = array_sum(array_map(function ($d) { return $d['terug']; }, $dagen));
// Begrensd vóór het vergelijken: 'Les af' zonder 'Eerste opgave' in dezelfde periode kan boven 100% uitkomen.
$pAf = $speeldeNu ? min(100, (int) pct($afGemetenNu, $speeldeNu)) : null;
$pAfToen = $vorig['speelde'] ? min(100, (int) pct($vorig['afGemeten'], $vorig['speelde'])) : null;
$bekendNu = array_sum(array_map(function ($d) { return $d['bekend']; }, $dagen));
$pTerug = $bekendNu ? pct($terugNu, $bekendNu) : null;
$pTerugToen = $vorig['bekend'] ? pct($vorig['terug'], $vorig['bekend']) : null;
// Opent een nieuw apparaat een les? Keren een les geopend, gedeeld door bezoeken, dus een
// bezoek met twee lessen telt dubbel: begrensd op 100% (conversie, 76e review).
$nieuwNu = array_sum(array_map(function ($d) { return $d['nieuw']; }, $dagen));
$lesNieuwNu = array_sum(array_map(function ($d) { return $d['lesNieuw']; }, $dagen));
$pLesNieuw = $nieuwNu ? min(100, (int) pct($lesNieuwNu, $nieuwNu)) : null;
$pLesNieuwToen = $vorig['nieuw'] && $vorig['apparaat'] ? min(100, (int) pct($vorig['lesNieuw'], $vorig['nieuw'])) : null;
$berichten = laatsteBerichten(30);
$nieuweBerichten = count(array_filter($berichten, function ($b) use ($start) { return empty($b['r']) && substr((string) ($b['t'] ?? ''), 0, 10) >= $start; }));

$v = function ($x) use ($vergelijkbaar) { return $vergelijkbaar ? $x : null; };
$h .= '<section><h2>In het kort</h2><p class="zacht">De laatste ' . $periode . ' dagen. '
    . ($vergelijkbaar ? 'Pijltjes vergelijken met de ' . $periode . ' dagen daarvóór.'
        : 'Nog geen volledige vorige periode om mee te vergelijken (de tellingen zijn schoon vanaf ' . e(SCHOON_VANAF) . '), dus nog geen pijltjes.')
    . '</p><div class="kernen">'
    . kerncijfer((string) $totaal['Bezoek'], 'bezoeken', 'Keer dat de app werd geopend. Zonder ID\'s: geen unieke bezoekers.', $totaal['Bezoek'], $v($vorig['bezoek']), false)
    . kerncijfer((string) $totaal['Les af'], 'lessen afgemaakt', 'Tot en met de beloning.', $totaal['Les af'], $v($vorig['af']), false)
    . kerncijfer($pAf === null ? '–' : $pAf . '%', 'maakt de les af', 'Van wie een les begon te spelen (eerste tik op een opgave).', $pAf, $v($pAfToen), true)
    . kerncijfer($pLesNieuw === null ? '–' : $pLesNieuw . '%', 'nieuw apparaat opent een les', 'Keren een les geopend op een apparaat zonder geoefende dag, gedeeld door bezoeken van zo\'n apparaat. Hooguit 100%.', $pLesNieuw, $v($pLesNieuwToen), true)
    . kerncijfer($pTerug === null ? '–' : $pTerug . '%', 'komt terug', 'Van de bezoeken op een apparaat waarop al geoefend is: hoeveel op 2 of meer dagen (' . $terugNu . ' bezoeken).', $pTerug, $v($pTerugToen), true)
    . '</div>';
if ($nieuweBerichten) {
    // Uit de laatste 30 berichten: daarboven staat er "30 of meer".
    $h .= '<p style="margin:12px 0 0"><a href="#berichten">' . ($nieuweBerichten >= 30 ? '30 of meer' : $nieuweBerichten) . ' '
        . ($nieuweBerichten === 1 ? 'bericht' : 'berichten') . ' van ouders in deze periode</a></p>';
}
$h .= '<nav class="inhoud" aria-label="Inhoud"><a href="#doen">1 · Wat nu doen?</a><a href="#gaat">2 · Hoe gaat het?</a>'
    . '<a href="#afhaken">3 · Waar haken ze af?</a><a href="#spelen">4 · Wat doen ze verder?</a><a href="#berichten">5 · Berichten en herkomst</a></nav>';
$h .= '<details><summary class="zacht">Alle aantallen</summary><div class="cijfers" style="margin-top:10px">';
foreach ([
    ['Bezoek', 'keer de app geopend'],
    ['pageview', 'schermen bekeken'],
    ['Profiel gemaakt', 'profielen gemaakt'],
    ['Les begonnen', 'lessen begonnen'],
    ['Les af', 'lessen afgemaakt'],
    ['Partij', 'partijen uitgespeeld'],
    ['Minispel rondje', 'minispelrondjes'],
] as [$k, $label]) {
    $h .= '<div class="cijfer"><b>' . $totaal[$k] . '</b><span>' . e($label) . '</span></div>';
}
$h .= '</div><p class="zacht" style="margin:10px 0 0">Tijden in UTC. Alleen vanaf ' . e(SCHOON_VANAF) . ': daarvóór telde '
    . 'Googlebot mee, die elke les uit de sitemap één keer opende. Zoekmachines tellen nu niet meer mee.</p></details></section>';

$somUitleg = somUitleg($uitleg);
$nieuwApparaat = $geoefend['nog niet'] ?? 0;
/**
 * 'Les begonnen' stuurt sinds november 2026 'apparaat' en 'binnen'. Trechter en bevindingen
 * gebruiken ze pas als de hele periode na de publicatie valt (dan zat het al in de periode
 * ervóór): anders staan een paar gemeten dagen tegenover een hele periode bezoeken
 * (conversie, 66e review). Uit de gegevens, niet uit een datum: publiceren gaat met de hand.
 */
$apparaatMeet = $vorig['apparaat'];
$lijstBevindingen = bevindingen($lessen, $titels, $lesInfo, $volgorde, $lastig, $stemBron, $uitleg, $somUitleg, $geluid, $nieuwApparaat, $binnenkomst, $totaal['Bezoek'], $apparaatMeet);
$soortNaam = ['uitleg' => 'Uitleg', 'les' => 'Les', 'opgave' => 'Opgave', 'stem' => 'Stem', 'binnenkomst' => 'Binnenkomst'];
$h .= hoofdstuk('doen', '1 · Wat nu doen?', 'De grootste knelpunten, uitgerekend uit alles hieronder.');
$h .= '<section><h2>Waar verbeteren?</h2><p class="zacht">Uitgerekend uit de tellingen hieronder, wat het vaakst voorkwam eerst. '
    . 'Elke regel noemt zijn getallen; bij weinig metingen is het een aanwijzing, geen bewijs. Het zijn vragen om na te lopen, '
    . 'geen opdrachten: verander nooit een regel of uitzondering in een les alleen omdat een getal dat zegt.</p>';
if ($lijstBevindingen) {
    $h .= '<ol class="bevindingen">';
    foreach (array_slice($lijstBevindingen, 0, 8) as $b) {
        $h .= '<li><span class="label">' . e($soortNaam[$b['soort']] ?? $b['soort']) . '</span> ' . e($b['wat'])
            . '<br><span class="zacht">→ ' . e($b['doe']) . '</span></li>';
    }
    $h .= '</ol>';
} else {
    $h .= '<p class="zacht">Niets wat eruit springt, of nog te weinig gegevens.</p>';
}
$h .= '</section>';

$kolom = function (string $k) use ($dagen) {
    return array_map(function ($d) use ($k) { return $d[$k]; }, $dagen);
};
$h .= hoofdstuk('gaat', '2 · Hoe gaat het?', 'Groeit het gebruik, en wordt de app beter? Kijk vooral naar de percentages: die worden niet vanzelf hoger in een drukke week.');
$h .= '<section><h2>Verloop per dag</h2><p class="zacht">Een stippellijn is de dag waarop een nieuwe versie van de app online kwam.</p><div class="raster">'
    . staven('Bezoeken', $kolom('bezoek'), $versies)
    . staven('Lessen afgemaakt', $kolom('af'), $versies)
    . staven('Partijen', $kolom('partij'), $versies)
    . staven('Minispelrondjes', $kolom('rondje'), $versies)
    . '</div>';
$h .= '<details><summary class="zacht">Als tabel</summary><table>';
foreach (array_reverse($dagen, true) as $dag => $d) {
    $h .= '<tr><td>' . e($dag) . '</td><td class="n">' . $d['bezoek'] . ' bezoeken</td><td class="n">' . $d['af']
        . ' lessen af</td><td class="n">' . $d['partij'] . ' partijen</td><td class="n">' . $d['rondje'] . ' rondjes</td></tr>';
}
$h .= '</table></details></section>';

$per = $periode <= 7 ? 'per dag' : 'per week';
$h .= '<section><h2>Wordt het beter? (' . $per . ')</h2><p class="zacht">Percentages, zodat een drukke week niet '
    . 'vanzelf beter lijkt. Een punt verschijnt pas vanaf 5 metingen. Een stippellijn is een nieuwe versie van de app.</p><div class="raster">'
    . lijn('Lessen afgemaakt', perStuk($dagen, $periode, 'afGemeten', 'speelde'), 'Van de gespeelde lessen, hoeveel er af kwamen.', $versies)
    . lijn('Nieuw apparaat opent een les', perStuk($dagen, $periode, 'lesNieuw', 'nieuw', true), 'Keren een les geopend op een nieuw apparaat, per bezoek van zo\'n apparaat. Hooguit 100%.', $versies)
    . lijn('Komt terug', perStuk($dagen, $periode, 'terug', 'bekend'), 'Van de bezoeken op een apparaat waarop al geoefend is: hoeveel op 2 of meer dagen.', $versies)
    . lijn('Speelt 5 minuten of langer', perStuk($dagen, $periode, 'lang', 'stukken'), 'Van de speelstukken, hoeveel 5 minuten of langer duurden.', $versies)
    . '</div>' . versieRegel($versies, $start) . '</section>';

$h .= hoofdstuk('afhaken', '3 · Waar haken ze af?', 'Van binnenkomst tot de laatste opgave: waar gaan kinderen weg, en waar lopen ze vast?');
// De trechter: van een nieuw apparaat naar de eerste les, af, en een profiel. Zonder ID's
// zijn het losse aantallen naast elkaar, geen gevolgde paden.
$eerste = $volgorde ? (string) array_search(0, $volgorde, true) : '';
$stappen = [
    ['Bezoek op een apparaat zonder geoefende dag', $nieuwApparaat],
    // Zodra gemeten: alleen op nieuwe apparaten, net als de rij erboven. Anders wordt de trechter breder.
    ['Eerste les geopend' . ($eerste !== '' ? ' (' . ($titels[$eerste] ?? $eerste) . ')' : '') . ($apparaatMeet ? ' op zo\'n apparaat' : ''),
        $apparaatMeet ? ($lessen[$eerste]['nieuwApp'] ?? 0) : ($lessen[$eerste]['nieuw'] ?? 0)],
    ['Eerste les gespeeld (eerste tik op een opgave)', $lessen[$eerste]['speelde'] ?? 0],
    ['Eerste les af', $lessen[$eerste]['af'] ?? 0],
    // Zonder broertjes en zusjes: die maken geen ouder die net binnenkwam.
    ['Profiel gemaakt', $totaal['Profiel gemaakt'] - ($profielNa['al een profiel'] ?? 0)],
];
// Elke les, niet alleen de eerste: wie via een schaakregelpagina in /les/paard-1/ belandt,
// kwam ook bij een les. Alleen als 'Les begonnen' het al meestuurt (sinds november 2026).
if ($apparaatMeet) {
    array_splice($stappen, 1, 0, [['Keer een les geopend op zo\'n apparaat (elke les)', array_sum(array_map(function ($l) { return $l['nieuwApp'] ?? 0; }, $lessen))]]);
}
$h .= '<section><h2>Van binnenkomst naar profiel</h2><p class="zacht">Losse aantallen in dezelfde periode, geen gevolgde '
    . 'bezoekers: er zijn geen ID\'s. Een kind kan ook zonder profiel spelen; de sterren gaan mee als er later een komt.'
    . ($apparaatMeet ? ' De rijen over lessen tellen keren, geen bezoeken: één bezoek kan meer lessen openen.'
        : ' Zodra een hele periode met de nieuwe meting bestaat, telt de trechter alleen nieuwe apparaten.') . '</p><table>';
foreach ($stappen as [$label, $n]) {
    $h .= '<tr><td>' . e($label) . '</td><td class="n">' . $n . '</td><td>' . balk((int) $n, max(1, $nieuwApparaat)) . '</td></tr>';
}
$h .= '</table>';
if ($profielNa) {
    $zinnen = [
        'geen les' => 'meteen (nog geen les)',
        '1 les' => 'na 1 les als gast',
        '2 of meer' => 'na 2 of meer lessen als gast',
        'al een profiel' => 'voor een tweede kind',
        '?' => 'van vóór deze meting',
    ];
    $delen = [];
    foreach ($zinnen as $k => $zin) {
        if (isset($profielNa[$k])) $delen[] = $profielNa[$k] . ' ' . $zin;
    }
    if ($delen) $h .= '<p class="zacht" style="margin:10px 0 0">Van de profielen: ' . e(implode(', ', $delen)) . '.</p>';
}
if ($binnenkomst) {
    arsort($binnenkomst);
    $h .= '<h3 style="font-size:.95rem;margin:14px 0 6px">Waar komt een bezoek zonder geoefende dag binnen?</h3><table>';
    foreach ($binnenkomst as $g => $n) {
        $h .= '<tr><td>' . e($g === 'les' ? 'een les' : ($g === 'startpagina' || $g === 'overig' ? $g : '/' . $g . '/')) . '</td><td class="n">' . $n . '</td><td>'
            . balk($n, max($binnenkomst)) . '</td></tr>';
    }
    // Een gedeeld diploma linkt naar de startpagina, niet naar /diploma/ (76e review): wie via
    // een gedeeld diploma komt, staat dus bij "startpagina".
    $h .= '</table><p class="zacht" style="margin:6px 0 0">Gedeelde links (een diploma, een afgemaakte wereld) komen binnen op de startpagina. '
        . 'Hoe vaak er gedeeld werd staat bij "Gedeeld"; waar ontvangers vandaan komen (WhatsApp, mail) bij de verwijzers.</p>';
}
// Klikt wie op een regelpagina staat door naar een les? Naast elkaar: bezoeken van de pagina
// en klikken naar een les (knop boven, knop onder, of "Begin bij de eerste les").
$h .= '<h3 style="font-size:.95rem;margin:14px 0 6px">Van een regelpagina naar een les</h3>';
if (gmdate('Y-m-d', $nu) < REGEL_NAAR_LES_VANAF) {
    $h .= '<p class="zacht">Wordt geteld vanaf ' . REGEL_NAAR_LES_VANAF . '.</p>';
} else {
    $regels = [];
    foreach ($schermen as $p => $n) {
        if (preg_match('#^/schaakregels/([a-z0-9-]+)/$#', $p, $m)) $regels[$m[1]] = $n;
    }
    foreach ($knoppen['Regel naar les'] as $o => $_) $regels[$o] = $regels[$o] ?? 0;
    arsort($regels);
    if (!$regels) {
        $h .= '<p class="zacht">Nog geen bezoek op een regelpagina.</p>';
    } else {
        $h .= '<table><tr><th>Onderwerp</th><th class="n">Bezoeken</th><th class="n">Naar les</th><th class="n">nieuw apparaat</th><th class="n">%</th></tr>';
        foreach ($regels as $o => $n) {
            $k = $knoppen['Regel naar les'][$o] ?? ['alle' => 0, 'nieuw' => 0];
            $h .= '<tr><td>' . e($o) . '</td><td class="n">' . $n . '</td><td class="n">' . $k['alle'] . '</td><td class="n">' . $k['nieuw']
                . '</td><td class="n">' . ($n ? (int) min(100, round($k['alle'] / $n * 100)) . '%' : '') . '</td></tr>';
        }
        $h .= '</table><p class="zacht">Losse aantallen, geen gevolgde bezoekers. Bezoeken telt ook wie de pagina vaker opende, dus het percentage is eerder te laag dan te hoog.</p>';
    }
}
$h .= '</section>';

$fases = ['kijken', 'meedoen', 'zelf', 'toets'];
$h .= '<section><h2>Lessen: waar haken kinderen af?</h2>'
    . '<p class="zacht">Elke les heeft vier stappen. Zie je in een kolom "Gestopt in" een fel gekleurd vakje, dan gaan daar veel kinderen weg. '
    . 'Op een telefoon blijft de lesnaam staan als je de tabel opzij schuift.</p>'
    . '<dl class="legenda"><dt>kijken</dt><dd>Pip legt uit, het kind tikt op Verder.</dd>'
    . '<dt>meedoen</dt><dd>Eerste opgaven, met Pip die helpt.</dd>'
    . '<dt>zelf</dt><dd>Opgaven zonder hulp.</dd>'
    . '<dt>toets</dt><dd>De laatste opgaven, voor de sterren.</dd>'
    . '<dt>Geopend</dt><dd>Keer dat de les begon (niet verder gegaan waar het kind was gebleven). "3 direct": zo vaak kwam iemand op een nieuw apparaat meteen op deze les binnen, vaak om even te kijken.</dd>'
    . '<dt>Gespeeld</dt><dd>Keer dat een kind in een nieuwe les de eerste opgave aantikte.</dd>'
    . '<dt>Af %</dt><dd>Van wie speelde, hoeveel de les afmaakten. <span style="color:var(--groen);font-weight:700">Groen</span> 80% of meer, '
    . '<span style="color:var(--accent);font-weight:700">oranje</span> onder 60%. Pas gekleurd vanaf 3 keer gespeeld.</dd>'
    . '<dt>Gestopt in</dt><dd>Hoe feller, hoe groter het deel van wie de les begon. Pas gekleurd vanaf 3 keer begonnen: '
    . 'bij één of twee kinderen is één stopper al "veel".</dd></dl>';
if ($lessen) {
    $weinig = [];
    // Af % direct na de les: op een telefoon is dat de kolom die je zonder schuiven ziet.
    $h .= '<table class="lessen"><tr><th rowspan="2">Les</th><th rowspan="2" class="n" title="Van wie speelde">Af %</th>'
        . '<th rowspan="2" class="n">Geopend</th><th rowspan="2" class="n">Gespeeld</th>'
        . '<th rowspan="2" class="n mob-weg" title="Verder gegaan waar het kind gebleven was">Hervat</th>'
        . '<th rowspan="2" class="n">Af</th><th rowspan="2" class="n mob-weg" title="Gemiddeld aantal sterren">★</th>'
        . '<th colspan="4" class="midden">Gestopt in</th></tr><tr>';
    foreach ($fases as $f) $h .= '<th class="n">' . e($f) . '</th>';
    $h .= '</tr>';
    foreach ($lessen as $id => $l) {
        $begonnen = $l['nieuw'];
        $speelde = $l['speelde'] ?? 0;
        // Eén keer geopend en verder niets: die lessen samen op één regel. Niet een les die
        // hervat werd of waarin vaker gestopt is: daar gebeurde wel iets (codebase, 65e review).
        if ($begonnen === 1 && $speelde === 0 && $l['af'] === 0 && $l['hervat'] === 0 && array_sum($l['gestopt']) <= 1) {
            $weinig[] = $titels[$id] ?? $id;
            continue;
        }
        $pct = $speelde ? (int) min(100, round($l['afGemeten'] / $speelde * 100)) : null;
        $kleur = $pct === null || $speelde < 3 ? '' : ($pct >= 80 ? 'goed' : ($pct >= 60 ? 'matig' : 'slecht'));
        $h .= '<tr><td title="' . e($id) . '">' . e($titels[$id] ?? $id) . '</td><td class="n ' . $kleur . '">'
            . ($pct === null ? '' : $pct . '%') . '</td><td class="n">' . $begonnen
            // Zichtbaar en niet als tooltip: die verschijnt niet op een telefoon.
            . (($l['binnenNieuw'] ?? 0) ? '<br><small class="zacht">' . $l['binnenNieuw'] . ' direct</small>' : '')
            . '</td><td class="n">' . $speelde . '</td><td class="n mob-weg">' . ($l['hervat'] ?: '') . '</td><td class="n">' . $l['af']
            . '</td><td class="n mob-weg">' . ($l['af'] ? number_format($l['sterren'] / $l['af'], 1, ',', '') : '') . '</td>';
        // Noemer: alle keren dat de les open was, ook hervat. Kleur pas vanaf 3.
        $open = $begonnen + $l['hervat'];
        foreach ($fases as $f) {
            $n = $l['gestopt'][$f] ?? 0;
            $deel = $open ? min(1, $n / $open) : 0;
            $heet = !$n || $open < 3 ? '' : ($deel >= 0.3 ? ' heet3' : ($deel >= 0.15 ? ' heet2' : ' heet1'));
            $h .= '<td class="n' . $heet . '" title="' . ($n ? e($n . ' van ' . $open . ' keer open') : '') . '">' . ($n ?: '') . '</td>';
        }
        $h .= '</tr>';
    }
    $h .= '</table>';
    if ($weinig) {
        $h .= '<p class="zacht">Eén keer geopend, niet gespeeld (zegt nog niets): ' . e(implode(', ', $weinig)) . '.</p>';
    }
    $h .= '<p class="zacht">Gestopt = weggegaan vóór het eind, ook door de tab te sluiten of de tablet op slot te doen. '
        . 'Eén keer per keer dat de les open was. Wie later terugkomt en de les afmaakt, telt ook bij af. Af % vanaf ' . e(SPEELDE_VANAF) . '.</p>';
} else {
    $h .= '<p class="zacht">Nog geen lessen.</p>';
}
$h .= '</section>';

// Pips stem: ligt afhaken in de uitleg aan de stem? Zie de telling "Uitleg" in het lesscherm.
$h .= '<section><h2>Pips stem</h2><p class="zacht">Telt sinds ' . e(STEM_VANAF) . '. "Uitleg" is de fase kijken, alleen de eerste keer '
    . 'bij een les die nog niet af was. "Weg" is ook de tab sluiten of de tablet op slot doen, net als bij "Les gestopt": wie even '
    . 'weg was en terugkwam, telt toch als weg. Doorgetikt = op Verder getikt terwijl Pip al even hoorbaar praatte.</p>';
$bronTotaal = array_sum($stemBron);
if ($bronTotaal) {
    $h .= '<h3 class="klein">Hoe klonk Pip? (één keer per bezoek)</h3><table><tr><th>Klonk als</th><th class="n">Aantal</th><th class="n">%</th><th></th></tr>';
    foreach (['opname' => 'ingesproken stem', 'apparaat' => 'stem van het apparaat'] as $k => $label) {
        $n = $stemBron[$k] ?? 0;
        $h .= '<tr><td>' . e($label) . '</td><td class="n">' . $n . '</td><td class="n">' . pct($n, $bronTotaal) . '%</td><td>'
            . balk($n, $bronTotaal, $k === 'apparaat') . '</td></tr>';
    }
    $h .= '</table>';
}
$keuzeTotaal = array_sum($stemKeuze);
if ($keuzeTotaal) {
    $h .= '<h3 class="klein">Welke stem stond aan? (één keer per bezoek, sinds 19 december 2026)</h3>'
        . '<table><tr><th>Stem</th><th class="n">Aantal</th><th class="n">%</th><th></th></tr>';
    foreach (['vrouw' => 'vrouwenstem', 'man' => 'mannenstem (Berend)'] as $k => $label) {
        $n = $stemKeuze[$k] ?? 0;
        $h .= '<tr><td>' . e($label) . '</td><td class="n">' . $n . '</td><td class="n">' . pct($n, $keuzeTotaal) . '%</td><td>'
            . balk($n, $keuzeTotaal) . '</td></tr>';
    }
    $h .= '</table>';
}
if ($uitleg) {
    $som = $somUitleg;
    $h .= '<h3 class="klein">Weg tijdens de uitleg, met en zonder stem</h3>'
        . '<p class="zacht">' . $som['voorTik'] . ' keer ging een kind weg bij zin 1, zonder één tik: vaak kijkers, en Pip was dan vaak nog niet te horen '
        . '(geluid wacht op de eerste tik). Die tellen hieronder niet mee.</p><table>'
        . '<tr><th>Stem</th><th class="n">Uitleggen</th><th class="n">Weg</th><th class="n">Weg %</th></tr>';
    foreach (['aan' => 'Stem aan', 'uit' => 'Stem uit'] as $st => $label) {
        $n = $som[$st]['verder'] + $som[$st]['weg'];
        $p = pct($som[$st]['weg'], $n);
        $h .= '<tr><td>' . $label . '</td><td class="n">' . $n . '</td><td class="n">' . $som[$st]['weg'] . '</td><td class="n">' . ($p === null ? '' : $p . '%') . '</td></tr>';
    }
    $h .= '</table><p class="zacht">Wie de stem uit heeft, is vaak ouder of heeft een ouder ernaast: een verschil wijst niet vanzelf op de stem.</p>';
    $doorTotaal = array_sum($som['door']);
    if ($doorTotaal) {
        $h .= '<h3 class="klein">Wacht een kind Pip af? (uitgespeelde uitleggen, stem aan)</h3><table><tr><th>Kind</th><th class="n">Aantal</th><th class="n">%</th><th></th></tr>';
        foreach (['geen' => 'luisterde elke zin uit', 'soms' => 'tikte soms door', 'meestal' => 'tikte meestal door'] as $k => $label) {
            $n = $som['door'][$k];
            $h .= '<tr><td>' . e($label) . '</td><td class="n">' . $n . '</td><td class="n">' . pct($n, $doorTotaal) . '%</td><td>'
                . balk($n, $doorTotaal, $k === 'meestal') . '</td></tr>';
        }
        $h .= '</table>';
    }
    $h .= '<h3 class="klein">Per les</h3><table class="lessen"><tr><th>Les</th><th class="n">Uitleg</th>'
        . '<th class="n" title="Weg bij zin 1, zonder één tik">Weg bij 1</th><th>Later weg (zin)</th><th class="n" title="Soms of meestal doorgetikt">Door</th></tr>';
    $ids = array_keys($uitleg);
    usort($ids, function ($a, $b) use ($volgorde) { return ($volgorde[$a] ?? 9999) <=> ($volgorde[$b] ?? 9999) ?: strcmp($a, $b); });
    foreach ($ids as $id) {
        $u = $uitleg[$id];
        ksort($u['wegZin']);
        $zinnen = [];
        foreach ($u['wegZin'] as $z => $n) if ($z >= 2) $zinnen[] = $z . ($n > 1 ? ' (' . $n . '×)' : '');
        $h .= '<tr><td title="' . e($id) . '">' . e($titels[$id] ?? $id) . '</td><td class="n">' . ($u['verder'] + $u['weg'])
            . '</td><td class="n">' . (($u['wegZin'][1] ?? 0) ?: '') . '</td><td class="breek">' . e(implode(', ', $zinnen)) . '</td><td class="n">'
            . (($u['door']['soms'] + $u['door']['meestal']) ?: '') . '</td></tr>';
    }
    $h .= '</table>';
}
if ($geluid) {
    $h .= '<h3 class="klein">Geluid aan- of uitgezet</h3><table><tr><th>Door</th><th class="n">Uit</th><th class="n">Aan</th><th>Waar</th></tr>';
    foreach (['kind' => 'kind (bel)', 'ouder' => 'ouder'] as $k => $label) {
        if (!isset($geluid[$k])) continue;
        $paden = $geluid[$k]['pad'] ?? [];
        arsort($paden);
        $waar = [];
        foreach (array_slice($paden, 0, 4, true) as $p => $n) $waar[] = e($p) . ' ' . $n . '×';
        $h .= '<tr><td>' . e($label) . '</td><td class="n">' . ($geluid[$k]['uit'] ?? 0) . '</td><td class="n">' . ($geluid[$k]['aan'] ?? 0)
            . '</td><td class="breek">' . implode('<br>', $waar) . '</td></tr>';
    }
    $h .= '</table>';
}
if (!$bronTotaal && !$uitleg && !$geluid) $h .= '<p class="zacht">Nog geen metingen: deze tellingen bestaan sinds ' . e(STEM_VANAF) . '.</p>';
$h .= '</section>';

// Waar lopen kinderen vast: per opgave hoe vaak er om een hint gevraagd of vaak mis
// getikt werd, als deel van hoe vaak de les begon. Absolute aantallen zetten de lessen
// uit de eerste werelden altijd bovenaan, alleen omdat daar de meeste kinderen zijn.
$h .= '<section><h2>Opgaven: waar lopen kinderen vast?</h2><p class="zacht">De lastigste opgaven bovenaan. '
    . '<strong>Vast</strong> = bij hoeveel van de keren dat de les begon een kind om een hint vroeg of vaak mis tikte '
    . '(3 keer, bij een quiz 2 keer). "zelf 2" is de tweede opgave in de stap zelf. Bij minder dan 5 keer begonnen is één kind al veel: '
    . 'die staan grijs.</p>';
if ($lastig) {
    $rijen = [];
    foreach ($lastig as $sleutel => $o) {
        [$id, $opgave] = explode('|', $sleutel, 2);
        $begon = isset($lessen[$id]) ? $lessen[$id]['nieuw'] + $lessen[$id]['hervat'] : 0;
        $vast = max($o['hint'], $o['missers']);
        $rijen[] = ['id' => $id, 'opgave' => $opgave, 'o' => $o, 'begon' => $begon,
            'pct' => $begon ? min(100, (int) round($vast / $begon * 100)) : null, 'vast' => $vast];
    }
    usort($rijen, function ($a, $b) {
        return ($b['pct'] ?? -1) <=> ($a['pct'] ?? -1) ?: $b['vast'] <=> $a['vast'];
    });
    // "Vast" direct na de les: daarop staat de tabel gesorteerd, en op een telefoon viel
    // hij als laatste kolom buiten beeld (negentiende review, L2).
    $h .= '<table class="lessen"><tr><th>Les</th><th class="n">Vast</th><th>Opgave</th><th class="n">Begon</th>'
        . '<th class="n">Hint</th><th class="n">Vaak mis</th></tr>';
    foreach (array_slice($rijen, 0, 30) as $r) {
        // "zelf-2" is de plek in de fase; voor het lezen "zelf 2" (kort, past op een telefoon).
        $plek = preg_replace('/^([a-z]+)-(\d+)$/', '$1 $2', $r['opgave']);
        $grijs = $r['begon'] < 5 ? ' class="zacht"' : '';
        $h .= '<tr' . $grijs . '><td title="' . e($r['id']) . '">' . e($titels[$r['id']] ?? $r['id']) . '</td><td class="n">'
            . ($r['pct'] === null ? '' : $r['pct'] . '%') . '</td><td>' . e($plek) . '</td><td class="n">' . $r['begon']
            . '</td><td class="n">' . ($r['o']['hint'] ?: '') . '</td><td class="n">' . ($r['o']['missers'] ?: '') . '</td></tr>';
    }
    $h .= '</table><p class="zacht">Het opgavenummer is de plek in de fase: wordt er in een les een opgave verschoven, '
        . 'dan tellen oude en nieuwe tellingen onder hetzelfde nummer.</p>';
} else {
    $h .= '<p class="zacht">Nog geen opgaven waar een kind vastliep.</p>';
}
$h .= '</section>';

$h .= hoofdstuk('spelen', '4 · Wat doen ze verder?', 'Achtergrond. Klik een kop open.');
$h .= '<section><h2>Waar spelen ze op?</h2><p class="zacht">Telt sinds ' . e(TOESTEL_VANAF) . '. Deel = van alle bezoeken. Gespeeld = keren dat een kind de eerste '
    . 'opgave van een les deed, Af % = lessen af gedeeld door gespeeld. Is Af % op één toestel duidelijk lager, dan is daar iets te '
    . 'verbeteren; bij minder dan 20 keer gespeeld zegt het nog weinig. Het toestel is een schatting: sommige tablets doen zich voor als computer.</p>';
if ($toestellen['toestel']) {
    foreach ([
        ['toestel', 'Toestel', ['telefoon' => 'telefoon', 'tablet' => 'tablet', 'computer' => 'computer']],
        ['systeem', 'Systeem', ['ios' => 'iPhone of iPad', 'android' => 'Android', 'windows' => 'Windows', 'mac' => 'Mac', 'chromebook' => 'Chromebook', 'anders' => 'anders']],
        ['open', 'Geopend', ['browser' => 'in de browser', 'app' => 'als app (beginscherm)']],
    ] as [$soort, $kop, $labels]) {
        $som = array_sum(array_column($toestellen[$soort], 'bezoek'));
        // De percentages voorop: op een telefoon zijn dat de kolommen die je zonder schuiven ziet.
        $h .= '<h3 class="klein">' . $kop . '</h3><table><tr><th>' . $kop . '</th><th class="n">Deel</th><th class="n">Af %</th><th class="n">Bezoeken</th><th class="n">Gespeeld</th><th class="n">Af</th></tr>';
        foreach ($labels as $k => $label) {
            $t = $toestellen[$soort][$k] ?? null;
            if ($t === null) continue;
            // Een hervatte les telt niet als gespeeld maar kan wel af: nooit boven de 100%.
            $af = pct($t['les af'], $t['eerste opgave']);
            $deel = pct($t['bezoek'], $som);
            $h .= '<tr><td>' . e($label) . '</td><td class="n">' . ($deel === null ? '' : $deel . '%') . '</td><td class="n">' . ($af === null ? '' : min(100, $af) . '%')
                . '</td><td class="n">' . $t['bezoek'] . '</td><td class="n">' . $t['eerste opgave'] . '</td><td class="n">' . $t['les af'] . '</td></tr>';
        }
        $h .= '</table>';
    }
} else {
    $h .= '<p class="zacht">Nog geen metingen.</p>';
}
$h .= '</section>';
$h .= inklap(verdeling('Hoe lang wordt er gespeeld?', $duur,
    ['minder dan 1 min', '1 tot 5 min', '5 tot 15 min', '15 tot 30 min', '30 min of meer'],
    'Aaneengesloten tijd dat de app in beeld was. Even van tab wisselen begint een nieuw stuk.'));
$h .= inklap(verdeling('Komen ze terug?', $geoefend,
    ['nog niet', '1 dag', '2 dagen', '3 tot 5 dagen', '6 tot 10 dagen', 'meer dan 10 dagen'],
    'Bij elk bezoek: op hoeveel verschillende dagen er op dat apparaat al geoefend is.'));

$p0 = strlen($h);
$h .= '<section><h2>Partijen</h2>';
if ($partijen) {
    $h .= '<table><tr><th>Tegen</th><th>Gewonnen</th><th>Verloren</th><th>Remise</th></tr>';
    ksort($partijen);
    foreach ($partijen as $t => $u) {
        $h .= '<tr><td>' . e($t) . '</td><td class="n">' . ($u['gewonnen'] ?? 0) . '</td><td class="n">'
            . ($u['verloren'] ?? 0) . '</td><td class="n">' . ($u['remise'] ?? 0) . '</td></tr>';
    }
    $h .= '</table><p class="zacht">Bij samen spelen staat "gewonnen" voor een uitgespeelde partij met een winnaar.</p>';
} else {
    $h .= '<p class="zacht">Nog geen partijen.</p>';
}
// "Wat zag Pip?" verschijnt alleen tegen tegenstanders met stukken: bij Mila en Kiki
// (pionnenspel) is er nooit een stuk om te pakken. Die tellen dus niet mee als noemer.
$metStukken = 0;
foreach ($partijen as $t => $u) {
    if (in_array($t, ['rens', 'bas', 'fien', 'oscar', 'bram'], true)) $metStukken += array_sum($u);
}
$tb = $knoppen['Terugblik'];
$h .= '<p><strong>Wat zag Pip?</strong> ';
if (gmdate('Y-m-d', $nu) < TERUGBLIK_VANAF) {
    $h .= '<span class="zacht">wordt geteld vanaf ' . TERUGBLIK_VANAF . '.</span>';
} else {
    $h .= 'bekeken: ' . array_sum($tb) . ' (kans gemist: ' . ($tb['gemist'] ?? 0) . ', zelf gepakt: ' . ($tb['mooi'] ?? 0)
        . '), bij ' . $metStukken . ' partijen tegen Rens en sterker.';
}
$h .= '</p></section>';
$h = substr($h, 0, $p0) . inklap(substr($h, $p0));

$h .= inklap(top('Minispellen (gehaalde rondjes)', $spellen, 20, 'Nog geen rondjes.'));
$h .= inklap(top('Gedeeld (waar · hoe)', $knoppen['Gedeeld'], 10, 'Nog niets gedeeld.'));
$h .= '<p class="zacht">Held naar les (het paard op de startpagina bracht iemand naar de les): '
    . $knoppen['Held naar les'] . '</p>';
$h .= inklap(top('Meest bekeken schermen', $schermen, 20, 'Nog niets.'));

$h .= hoofdstuk('berichten', '5 · Berichten en herkomst', 'Wat ouders schreven, en waar bezoekers vandaan komen.');
$h .= '<section id="berichten-lijst"><h2>Berichten van ouders</h2><p class="zacht">Via het formulier op /contact/. Ze gaan ook '
    . 'naar info@schaakmaatje.nl; hier staan ze voor als een mail niet aankwam. Na een jaar worden ze gewist. '
    . 'Staat er vaak "niet gemaild", dan verstuurt de hosting geen mail.</p>';
if ($berichten) {
    foreach ($berichten as $b) {
        $h .= '<div class="bericht"><p class="zacht" style="margin:0">' . e($b['t'] ?? '') . ' UTC · ' . e($b['s'] ?? '')
            . (!empty($b['r']) ? ' · <strong>waarschijnlijk een robot</strong>' : '')
            . (empty($b['r']) && isset($b['m']) && !$b['m'] ? ' · <strong>niet gemaild</strong>' : '')
            . (isset($b['e']) ? ' · <a href="mailto:' . e(rawurlencode((string) $b['e'])) . '">' . e($b['e']) . '</a>' : ' · geen adres')
            . '</p><p style="margin:4px 0 0;white-space:pre-wrap">' . e($b['b'] ?? '') . '</p></div>';
    }
} else {
    $h .= '<p class="zacht">Nog geen berichten.</p>';
}
$h .= '</section>';

$h .= inklap(top('Waar komen bezoekers vandaan?', $verwijzers, 10, 'Nog geen verwijzingen: bezoekers typten het adres zelf of kwamen via een app.'));

$piek = max($uren);
$p0 = strlen($h);
$h .= '<section><h2>Hoe laat? (UTC)</h2><table>';
foreach ($uren as $u => $n) {
    if (!$n) continue;
    $h .= '<tr><td>' . sprintf('%02d:00', $u) . '</td><td class="n">' . $n . '</td><td>' . balk($n, $piek) . '</td></tr>';
}
$h .= '</table></section>';
$h = substr($h, 0, $p0) . inklap(substr($h, $p0));

$h .= '<form method="post"><button name="uit" value="1">Uitloggen</button></form>';

// Onder de hoofdstukken zijn de secties h3, zodat een schermlezer per hoofdstuk kan
// navigeren (layout, 65e review). "In het kort" staat erboven en blijft h2.
$k = strpos($h, '<div class="hoofdstuk"');
if ($k !== false) {
    $h = substr($h, 0, $k) . str_replace(['<h2>', '</h2>', '</h2 data-hfd>'], ['<h3 class="kop">', '</h3>', '</h2>'], substr($h, $k));
}

// Elke tabel in een eigen schuifvak: zo schuift alleen de tabel opzij, niet de kop en de
// uitleg van de sectie mee (layout, vierenzestigste review).
$h = str_replace(['<table', '</table>'], ['<div class="schuif"><table', '</table></div>'], $h);

pagina('Teller van Schaakmaatje', $h);
