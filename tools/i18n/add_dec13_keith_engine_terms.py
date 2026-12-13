"""Bandit Keith's Fiendish Engine loadout (user, 2026-12-13): it replaces the Metalmorph loadout and starts with the
Assembly Line relic. The loadout name follows each language's official name of "Fiendish Engine Ω" (data/i18n/cards),
without the Ω. Name and text in all 10 languages, plus the catalog rows. The English keys are read from variant_relics.py,
so they always match the game's text. Never overwrites an existing translation. Each file is read right before it is
written, and only if it round-trips unchanged, because other sessions edit these files too."""
import json, re, runpy, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / 'tools/safe_write.py'))['install']()
import variant_relics
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh', 'zh-tw', 'ar']
TEXT = {k: t for k, _, _, t, _, _ in variant_relics.ROWS}
NAME = {k: n for k, n, *_ in variant_relics.ROWS}
LOADOUT = 'Fiendish Engine'
KEY = 'assembly_line'

NAMES = ('Fließband', 'Cadena de Montaje', 'Chaîne de Montage', 'Catena di Montaggio', '組立ライン', '조립 라인',
         'Linha de Montagem', '装配流水线', '裝配生產線', 'خط التجميع')
TEXTS = (
 'Einmal pro Spielzug, falls ein offenes Maschine-Monster, das du kontrollierst, durch Kampf oder einen Karteneffekt zerstört wird: Du kannst 1 Maschine-Monster der Stufe 7 oder niedriger in deinem Friedhof wählen, außer einem auf diese Weise zerstörten Monster; beschwöre es als Spezialbeschwörung in die Verteidigungsposition.',
 'Una vez por turno, si un monstruo Máquina boca arriba que controlas es destruido en batalla o por el efecto de una carta: Puedes seleccionar 1 monstruo Máquina de Nivel 7 o menor en tu Cementerio, excepto un monstruo destruido de esta forma; Invócalo de Modo Especial en Posición de Defensa.',
 "Une fois par tour, si un monstre Machine face recto que vous contrôlez est détruit au combat ou par un effet de carte : Vous pouvez cibler 1 monstre Machine de Niveau 7 ou moins dans votre Cimetière, sauf un monstre détruit de cette façon ; Invoquez-le Spécialement en Position de Défense.",
 "Una volta per turno, se un mostro Macchina scoperto che controlli viene distrutto in battaglia o dall'effetto di una carta: Puoi scegliere come bersaglio 1 mostro Macchina di Livello 7 o inferiore nel tuo Cimitero, eccetto un mostro distrutto in questo modo; Evocalo Specialmente in Posizione di Difesa.",
 '1ターンに1度、自分フィールドの表側表示の機械族モンスターが戦闘・効果で破壊された場合、そのモンスター以外の自分の墓地のレベル７以下の機械族モンスター１体を対象として発動できる。そのモンスターを守備表示で特殊召喚する。',
 '1턴에 1번, 자신 필드의 앞면 표시 기계족 몬스터가 전투 / 효과로 파괴되었을 경우, 그 몬스터 이외의 자신 묘지의 레벨 7 이하의 기계족 몬스터 1장을 대상으로 하고 발동할 수 있다. 그 몬스터를 수비 표시로 특수 소환한다.',
 'Uma vez por turno, se um monstro Máquina com a face para cima que você controla for destruído em batalha ou por efeito de card: Você pode escolher como alvo 1 monstro Máquina de Nível 7 ou menos no seu Cemitério, exceto um monstro destruído desta forma; Invoque-o por Invocação-Especial em Posição de Defesa.',
 '1回合1次，自己场上的表侧表示的机械族怪兽被战斗·效果破坏的场合，以那只怪兽以外的自己墓地1只7星以下的机械族怪兽为对象才能发动。那只怪兽守备表示特殊召唤。',
 '1回合1次，自己場上的表側表示的機械族怪獸被戰鬥·效果破壞的場合，以那隻怪獸以外的自己墓地1隻7星以下的機械族怪獸為對象才能發動。那隻怪獸以守備表示特殊召喚。',
 'مرة واحدة كل دور، إذا تم تدمير وحش آلي مكشوف تتحكم فيه بالمعركة أو بتأثير بطاقة: يمكنك استهداف وحش آلي واحد من المستوى 7 أو أقل في مقبرتك، باستثناء وحش تم تدميره بهذه الطريقة؛ استدعه استدعاءً خاصًا في وضعية الدفاع.')
LOADOUTS = ('Teuflische Maschine', 'Motor Demoníaco', 'Moteur Démoniaque', 'Motore Demoniaco', 'デモニック・モーター',
            '데모닉 모터', 'Motor Demoníaco', '魔机马达', '魔鬼馬達', 'المحرك الوحشي')
TERMS = {NAME[KEY]: NAMES, TEXT[KEY]: TEXTS, LOADOUT: LOADOUTS}


def rewrite(path, change):
    raw = path.read_text(encoding='utf-8-sig')
    value = json.loads(raw)
    assert json.dumps(value, ensure_ascii=False, indent=1) + '\n' == raw, f'{path} does not round-trip; edit it by hand'
    change(value)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


def bundle(path, lang):
    """android/web/i18n/<lang>.json (tools/i18n/build_bundles.py format): the terms go in its ui table."""
    raw = path.read_bytes().decode('utf8')
    value = json.loads(raw)
    assert json.dumps(value, ensure_ascii=False, separators=(',', ':')) == raw, f'{path} does not round-trip'
    for en, values in TERMS.items():
        value['ui'].setdefault(en, values[LANGS.index(lang)])
    new = json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    if new != raw:
        path.write_bytes(new.encode('utf8'))


def main():
    for i, lang in enumerate(LANGS):
        rewrite(ROOT / f'data/i18n/ui/{lang}.json', lambda table: [table.setdefault(en, values[i]) for en, values in TERMS.items()])
        bundle(ROOT / f'android/web/i18n/{lang}.json', lang)

    def catalog(rows):
        have = {(r['group'], r['en']) for r in rows}
        for en, ctx in ((NAME[KEY], f'relic name ({KEY})'), (TEXT[KEY], f'relic effect ({KEY})')):
            en = re.sub(r'\s+', ' ', en).strip()
            if ('relic', en) not in have:
                rows.append({'group': 'relic', 'en': en, 'kind': 'exact', 'ctx': ctx})
        if ('character', LOADOUT) not in have:
            rows.append({'group': 'character', 'en': LOADOUT, 'kind': 'exact', 'ctx': 'variant title of Bandit Keith'})
    rewrite(ROOT / 'data/i18n/catalog.json', catalog)


if __name__ == '__main__':
    main()
