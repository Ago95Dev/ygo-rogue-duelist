"""The user's Dec 13 fused relic (relics_dec13.py, Grandmaster's Scroll): name and text in de, es, fr, it, ja, ko, pt, zh,
zh-tw and ar, plus the catalog rows. The English keys are read from relics_dec13.py, so they always match the game's text.
Card names are the official ones from data/i18n/cards; wording follows Substitution Jutsu's and Metal Coating's existing
translations. Never overwrites an existing translation. Pass a folder to write into another copy of data/i18n."""
import json, re, runpy, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / 'tools/safe_write.py'))['install']()
import relics_dec13
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh', 'zh-tw', 'ar']
NAME = {k: n for k, n, *_ in relics_dec13.FUSED}
TEXT = {k: t for k, _, t, *_ in relics_dec13.FUSED}
BY_KEY = {
 'grandmasters_scroll': (
  ('Schriftrolle des Großmeisters', 'Pergamino del Gran Maestro', 'Parchemin du Grand Maître', 'Pergamena del Gran Maestro', '頭領の巻物',
   '두령의 두루마리', 'Pergaminho do Grão-Mestre', '头领的卷轴', '頭領的卷軸', 'مخطوطة المعلم الكبير'),
  ('Füge deiner Starthand 1 „Ninjitsu-Kunst der Verwandlung“ hinzu. Alle "Ninja"-Monster, die du kontrollierst, erhalten 500 ATK/DEF. Falls ein "Ninja"-Monster, das du kontrollierst, durch einen Karteneffekt zerstört wird: Beschwöre 1 "Ninja"-Monster als Spezialbeschwörung von deiner Hand oder aus deinem Friedhof in verdeckter Verteidigungsposition.',
   'Añade 1 "Ninjitsu Arte de la Transformación" a tu mano inicial. Los monstruos "Ninja" que controles ganan 500 ATK/DEF. Si un monstruo "Ninja" que controlas es destruido por un efecto de carta: Invoca de Modo Especial 1 monstruo "Ninja" desde tu mano o Cementerio en Posición de Defensa boca abajo.',
   'Ajoutez 1 "Art de la Métamorphose Nin-Jitsu" à votre main de départ. Les monstres "Ninja" que vous contrôlez gagnent 500 ATK/DEF. Si un monstre "Ninja" que vous contrôlez est détruit par un effet de carte : Invoquez Spécialement 1 monstre "Ninja" depuis votre main ou Cimetière en Position de Défense face verso.',
   'Aggiungi 1 "Arte della Trasformazione Ninjitsu" alla tua mano iniziale. I mostri "Ninja" che controlli guadagnano 500 ATK/DEF. Se un mostro "Ninja" che controlli viene distrutto da un effetto di una carta: Evoca Specialmente 1 mostro "Ninja" dalla tua mano o dal tuo Cimitero coperto in Posizione di Difesa.',
   '「忍法 変化の術」1枚を初期手札に加える。自分フィールドの「忍者」モンスターの攻撃力・守備力は500アップする。自分フィールドの「忍者」モンスターがカードの効果で破壊された場合に発動する。手札・墓地から「忍者」モンスター1体を裏側守備表示で特殊召喚する。',
   '「인법 변신술」 1장을 자신의 첫 패에 넣는다. 자신 필드의 "닌자" 몬스터의 공격력 / 수비력은 500 올린다. 자신 필드의 "닌자" 몬스터가 카드의 효과로 파괴되었을 경우에 발동한다. 패 / 묘지에서 "닌자" 몬스터 1장을 뒷면 수비 표시로 특수 소환한다.',
   'Adicione 1 "A Arte de Transformação Ninjitsu" à sua mão inicial. Os monstros "Ninja" que você controla ganham 500 de ATK/DEF. Se um monstro "Ninja" que você controla for destruído por um efeito de card: Invoque por Invocação-Especial 1 monstro "Ninja" da sua mão ou Cemitério em Posição de Defesa com a face para baixo.',
   '把1张「忍法 变化之术」加入自己的起手手卡。自己场上的「忍者」怪兽的攻击力·守备力上升500。自己场上的「忍者」怪兽被卡的效果破坏的场合发动。从手卡·墓地把1只「忍者」怪兽里侧守备表示特殊召唤。',
   '把1張「忍法 變化之術」加入自己的起手手牌。自己場上的「忍者」怪獸的攻擊力·守備力上升500。自己場上的「忍者」怪獸被卡的效果破壞的場合發動。從手牌·墓地把1隻「忍者」怪獸裡側守備表示特殊召喚。',
   'أضف 1 "فن النينجوتسو التحول" إلى يدك التي تبدأ بها. وحوش "نينجا" التي تتحكم فيها تكسب 500 هجوم/دفاع. إذا تم تدمير وحش "نينجا" تتحكم فيه بتأثير بطاقة: استدعِ استدعاءً خاصًا وحش "نينجا" واحدًا من يدك أو مقبرتك في وضع الدفاع المقلوب.'),
 ),
}
TERMS = {}
for key, (names, texts) in BY_KEY.items():
    TERMS[NAME[key]] = names
    TERMS[TEXT[key]] = texts


def main(base=ROOT / 'data/i18n'):
    base = Path(base)
    assert set(BY_KEY) == set(NAME), sorted(set(NAME) ^ set(BY_KEY))
    assert all(len(v) == len(LANGS) for v in TERMS.values())
    for i, lang in enumerate(LANGS):
        path = base / f'ui/{lang}.json'
        table = json.loads(path.read_text(encoding='utf-8-sig'))
        before = len(table)
        for en, values in TERMS.items():
            table.setdefault(en, values[i])
        if len(table) != before:
            path.write_text(json.dumps(table, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    path = base / 'catalog.json'
    rows = json.loads(path.read_text(encoding='utf-8-sig'))
    have = {(r['group'], r['en']) for r in rows}
    for key in BY_KEY:
        for en, ctx in ((NAME[key], f'relic name ({key})'), (TEXT[key], f'relic effect ({key})')):
            en = re.sub(r'\s+', ' ', en).strip()
            if ('relic', en) not in have:
                rows.append({'group': 'relic', 'en': en, 'kind': 'exact', 'ctx': ctx})
    path.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
