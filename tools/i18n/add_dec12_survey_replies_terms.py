"""Translations for the 50K survey results page: my replies to the 6 most asked-for things, the community thank-you at
the top, and the wish count line (survey-50k-results.js, user 2026-12-12).

The replies are the user's own words (lowercase "i" and small typos fixed); the thank-you was asked for as "a message
thanking all the feedback support from the community and shaped this game into what it is today". Each language uses
the game's own terms (shadow relic, fused relic, archetype, run, deck). Never overwrites an existing translation.

Run: python -B tools/i18n/add_dec12_survey_replies_terms.py, then tools/i18n/build_bundles.py.
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from safe_write import write_text  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ('de', 'es', 'fr', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-tw', 'ar')

THANKS = 'Thank you to the whole community for all the feedback and support. You shaped this game into what it is today.'
WISHES_LINE = 'The 6 things players asked for most, out of {0} wishes'
# Theme (tools/survey_report.py WISH_THEMES label) -> my reply, in English.
REPLIES = {
    "GX, 5D's and later eras": "I'm planning to work on a GX sequel for this game once I'm finished with v1.0, and then a sequel for that afterwards that covers 5D's and so on.",
    'Archetype and card support': "I'm not planning to add any more cards to the game. I've given a lot of archetypes extra support through relics, and for those archetypes that just didn't have any support in DM but got it later on, you can look forward to playing them in the sequel once I'm done with this game!",
    'More cards and packs': 'Same as the previous answer.',
    'Balance, difficulty and luck': "I got a lot of feedback about the game being too hard or too easy. The game definitely has a learning curve to it, and players that come from a roguelike deck builder background tend to have an easier time with it than players that come from competitive Yu-Gi-Oh! This game is very different from normal Yu-Gi-Oh!, and I promise that once you get used to the systems in place and know how to better prepare your decks for runs, it will become a lot easier, especially on the lower difficulties. I personally believe I've currently hit a good sweet spot in balancing, but if you disagree, feel free to voice that in the Discord. I really appreciate all the feedback I get, and I try to reply to everyone on there and have conversations about their feedback and suggestions to see if they fit in the game.",
    'More relics and relic ideas': "I am nearing the end stages for this game, so I'm not planning to add many more relics to it in order to not dilute the pool too much: there are already almost 400 relics in the game. That being said, if I get an exceptionally good idea I'm happy to add it, especially if it's for new fused relics or shadow relics. Please send them on Discord for me to look at. Also, the new mod support makes adding relics very easy, so if you want more relics, feel free to add them yourself or try someone else's mod out. For now the only hub for finding mods is also the Discord.",
    'More playable characters': "For playable characters, I'm absolutely not planning to add any more to this game. 36 is already a lot, and I'm still not done fine-tuning the balancing on each one of them. That being said, the Mod Maker and loader make it extremely easy for people to add their own character ideas to the game, please try it!",
}

R = list(REPLIES.values())
TERMS = {
    THANKS: (
        'Danke an die ganze Community für all das Feedback und die Unterstützung. Ihr habt dieses Spiel zu dem gemacht, was es heute ist.',
        'Gracias a toda la comunidad por todos los comentarios y el apoyo. Gracias a ella, este juego es lo que es hoy.',
        "Merci à toute la communauté pour tous vos retours et votre soutien. C'est grâce à vous que ce jeu est devenu ce qu'il est aujourd'hui.",
        'Grazie a tutta la community per tutti i feedback e il supporto. Questo gioco è diventato quello che è oggi grazie a voi.',
        'Obrigado a toda a comunidade por todo o feedback e apoio. Foi graças a vocês que este jogo se tornou o que é hoje.',
        'フィードバックと応援をくださったコミュニティの皆さん、本当にありがとうございます。このゲームが今の形になったのは皆さんのおかげです。',
        '피드백과 응원을 보내 주신 커뮤니티 여러분 모두 감사합니다. 이 게임이 지금의 모습이 된 건 여러분 덕분입니다.',
        '感谢整个社区的所有反馈和支持。是你们让这款游戏成为了今天的样子。',
        '感謝整個社群的所有回饋與支持。是你們讓這款遊戲成為今天的樣子。',
        'شكرًا لكل المجتمع على كل الملاحظات والدعم. أنتم من جعل هذه اللعبة على ما هي عليه اليوم.',
    ),
    WISHES_LINE: (
        'Die 6 Dinge, die sich Spieler am häufigsten gewünscht haben, von {0} Wünschen',
        'Las 6 cosas que más pidieron los jugadores, de {0} deseos',
        'Les 6 choses les plus demandées par les joueurs, sur {0} souhaits',
        'Le 6 cose più richieste dai giocatori, su {0} desideri',
        'As 6 coisas que os jogadores mais pediram, de {0} pedidos',
        'プレイヤーが最も多く求めた6つ（{0}件の要望より）',
        '플레이어가 가장 많이 요청한 6가지 ({0}개의 요청 중)',
        '玩家最想要的 6 件事（共 {0} 条愿望）',
        '玩家最想要的 6 件事（共 {0} 則願望）',
        'أكثر 6 أشياء طلبها اللاعبون، من أصل {0} أمنية',
    ),
    R[0]: (
        'Ich plane, nach v1.0 an einem GX-Nachfolger dieses Spiels zu arbeiten und danach an einem weiteren Nachfolger, der 5D\'s und alles Weitere abdeckt.',
        "Planeo trabajar en una secuela de GX de este juego cuando termine la v1.0, y después en una secuela de esa que cubra 5D's y lo que vino después.",
        "Je prévois de travailler sur une suite GX de ce jeu une fois la v1.0 terminée, puis sur une suite de celle-ci qui couvrira 5D's et les séries suivantes.",
        "Ho in programma di lavorare a un seguito GX di questo gioco una volta finita la v1.0, e poi a un seguito di quello che coprirà 5D's e le serie successive.",
        "Pretendo trabalhar numa sequência GX deste jogo quando terminar a v1.0 e, depois, numa sequência dessa que cubra 5D's e as séries seguintes.",
        "v1.0が完成したら、このゲームのGXの続編に取り組む予定です。その後、5D'sなどを扱うさらに次の続編も作るつもりです。",
        "v1.0을 마치면 이 게임의 GX 후속작을 작업할 계획이고, 그다음에는 5D's 이후를 다루는 또 다른 후속작을 만들 생각입니다.",
        "完成 v1.0 之后，我计划制作这款游戏的 GX 续作，之后还会再做一部涵盖 5D's 及以后时代的续作。",
        "完成 v1.0 之後，我計畫製作這款遊戲的 GX 續作，之後還會再做一部涵蓋 5D's 及之後時代的續作。",
        "أخطط للعمل على جزء ثانٍ لهذه اللعبة عن GX بعد أن أنتهي من الإصدار v1.0، ثم على جزء آخر بعده يغطي 5D's وما يليه.",
    ),
    R[1]: (
        'Ich plane nicht, dem Spiel weitere Karten hinzuzufügen. Viele Archetypen haben durch Relikte zusätzliche Unterstützung bekommen, und auf die Archetypen, die in DM einfach keine Unterstützung hatten und sie erst später bekamen, kannst du dich im Nachfolger freuen, sobald ich mit diesem Spiel fertig bin!',
        'No planeo añadir más cartas al juego. He dado apoyo extra a muchos arquetipos mediante reliquias, y los arquetipos que no tenían ningún apoyo en DM pero lo recibieron más tarde podrás jugarlos en la secuela cuando termine este juego.',
        "Je ne prévois pas d'ajouter d'autres cartes au jeu. J'ai donné à beaucoup d'archétypes un soutien supplémentaire grâce aux reliques, et les archétypes qui n'avaient aucun soutien dans DM mais en ont reçu plus tard, tu pourras les jouer dans la suite une fois ce jeu terminé !",
        'Non ho in programma di aggiungere altre carte al gioco. Ho dato a molti archetipi un supporto extra tramite le reliquie, e gli archetipi che in DM non avevano alcun supporto ma lo hanno ricevuto in seguito potrai giocarli nel seguito, quando avrò finito questo gioco!',
        'Não pretendo adicionar mais cartas ao jogo. Dei suporte extra a muitos arquétipos por meio de relíquias, e os arquétipos que não tinham nenhum suporte em DM mas ganharam depois você vai poder jogar na sequência, quando eu terminar este jogo!',
        'このゲームにこれ以上カードを追加する予定はありません。多くのカテゴリにはレリックで追加のサポートを用意しました。DMの時代にはサポートがなく後から強化されたカテゴリは、このゲームが完成した後の続編で遊べるので楽しみにしていてください！',
        '게임에 카드를 더 추가할 계획은 없습니다. 많은 아키타입에 유물로 추가 지원을 주었고, DM 시절에는 지원이 없다가 나중에 지원을 받은 아키타입은 이 게임을 끝낸 뒤 후속작에서 플레이할 수 있으니 기대해 주세요!',
        '我不打算再为游戏添加卡片了。我已经通过遗物为很多字段提供了额外支援；至于那些在 DM 时代没有支援、后来才得到支援的字段，等我完成这款游戏后，你就可以在续作中玩到它们了！',
        '我不打算再為遊戲加入卡片了。我已經透過遺物為許多字段提供了額外支援；至於那些在 DM 時代沒有支援、後來才得到支援的字段，等我完成這款遊戲後，你就能在續作中玩到它們了！',
        'لا أخطط لإضافة المزيد من البطاقات إلى اللعبة. لقد منحت كثيرًا من الأنماط دعمًا إضافيًا عبر الآثار، أما الأنماط التي لم يكن لها أي دعم في DM وحصلت عليه لاحقًا، فيمكنك أن تتطلع للعب بها في الجزء الثاني بعد أن أنتهي من هذه اللعبة!',
    ),
    R[2]: (
        'Wie bei der vorherigen Antwort.',
        'Igual que la respuesta anterior.',
        'Même réponse que la précédente.',
        'Come la risposta precedente.',
        'Igual à resposta anterior.',
        '前の回答と同じです。',
        '이전 답변과 같습니다.',
        '同上一条回答。',
        '同上一則回答。',
        'نفس الإجابة السابقة.',
    ),
    R[3]: (
        'Ich habe viel Feedback bekommen, dass das Spiel zu schwer oder zu leicht ist. Das Spiel hat definitiv eine Lernkurve, und Spieler mit Roguelike-Deckbuilder-Erfahrung tun sich damit meist leichter als Spieler, die vom kompetitiven Yu-Gi-Oh! kommen. Dieses Spiel ist ganz anders als normales Yu-Gi-Oh!, und ich verspreche dir: Sobald du dich an die Systeme gewöhnt hast und weißt, wie du deine Decks besser auf Durchläufe vorbereitest, wird es viel leichter, besonders auf den niedrigeren Schwierigkeitsgraden. Ich persönlich glaube, dass ich gerade einen guten Sweet Spot bei der Balance getroffen habe, aber wenn du anderer Meinung bist, sag es gern auf dem Discord. Ich schätze all das Feedback, das ich bekomme, sehr, und ich versuche, dort allen zu antworten und mich über ihr Feedback und ihre Vorschläge zu unterhalten, um zu sehen, ob sie ins Spiel passen.',
        'He recibido muchos comentarios de que el juego es demasiado difícil o demasiado fácil. El juego tiene sin duda una curva de aprendizaje, y a los jugadores que vienen de los roguelike de construcción de decks les suele resultar más fácil que a los que vienen del Yu-Gi-Oh! competitivo. Este juego es muy distinto del Yu-Gi-Oh! normal, y te prometo que, cuando te acostumbres a sus sistemas y sepas preparar mejor tus decks para las partidas, será mucho más fácil, sobre todo en las dificultades más bajas. Personalmente creo que ahora mismo el equilibrio está en un buen punto, pero si no estás de acuerdo, dilo en el Discord. Agradezco mucho todos los comentarios que recibo e intento responder a todo el mundo allí y hablar de sus comentarios y sugerencias para ver si encajan en el juego.',
        "J'ai reçu beaucoup de retours disant que le jeu est trop dur ou trop facile. Le jeu a clairement une courbe d'apprentissage, et les joueurs qui viennent des roguelikes de deckbuilding s'en sortent en général plus facilement que ceux qui viennent du Yu-Gi-Oh! compétitif. Ce jeu est très différent du Yu-Gi-Oh! classique, et je te promets qu'une fois habitué à ses systèmes, quand tu sauras mieux préparer tes decks pour tes parties, ça deviendra beaucoup plus facile, surtout dans les difficultés les plus basses. Personnellement, je pense avoir trouvé un bon équilibre pour l'instant, mais si tu n'es pas d'accord, n'hésite pas à le dire sur le Discord. J'apprécie vraiment tous les retours que je reçois, et j'essaie de répondre à tout le monde là-bas et de discuter de leurs retours et suggestions pour voir s'ils ont leur place dans le jeu.",
        "Ho ricevuto molti feedback sul gioco troppo difficile o troppo facile. Il gioco ha sicuramente una curva di apprendimento, e chi viene dai roguelike deck builder di solito se la cava meglio di chi viene dallo Yu-Gi-Oh! competitivo. Questo gioco è molto diverso dallo Yu-Gi-Oh! normale, e ti prometto che, una volta abituato ai suoi sistemi e quando saprai preparare meglio i tuoi Deck per le partite, diventerà molto più facile, soprattutto alle difficoltà più basse. Personalmente credo di aver trovato un buon equilibrio, ma se non sei d'accordo fammelo sapere sul Discord. Apprezzo davvero tutti i feedback che ricevo e cerco di rispondere a tutti lì e di parlare dei loro feedback e suggerimenti per vedere se si adattano al gioco.",
        'Recebi muito feedback dizendo que o jogo é difícil demais ou fácil demais. O jogo com certeza tem uma curva de aprendizado, e jogadores que vêm de roguelikes de construção de deck costumam ter mais facilidade do que os que vêm do Yu-Gi-Oh! competitivo. Este jogo é muito diferente do Yu-Gi-Oh! normal, e prometo que, quando você se acostumar com os sistemas e souber preparar melhor seus decks para as jornadas, vai ficar muito mais fácil, principalmente nas dificuldades mais baixas. Pessoalmente, acredito que cheguei a um bom equilíbrio, mas, se você discordar, fique à vontade para dizer no Discord. Agradeço muito todo o feedback que recebo e tento responder a todos lá e conversar sobre o feedback e as sugestões para ver se elas se encaixam no jogo.',
        'ゲームが難しすぎる、または簡単すぎるというフィードバックをたくさんいただきました。このゲームには確かに慣れが必要で、ローグライクのデッキ構築ゲーム出身のプレイヤーの方が、競技遊戯王出身のプレイヤーよりも馴染みやすい傾向があります。このゲームは普通の遊戯王とはかなり違いますが、システムに慣れてランに向けたデッキの準備がうまくできるようになれば、特に低い難易度ではずっと簡単になると約束します。個人的には今のバランスはちょうど良いところにあると思っていますが、そう思わない方はぜひDiscordで教えてください。いただくフィードバックにはとても感謝していて、Discordでは全員に返信し、フィードバックや提案がゲームに合うかどうかを話し合うようにしています。',
        '게임이 너무 어렵다거나 너무 쉽다는 피드백을 많이 받았습니다. 이 게임은 분명 익숙해지는 데 시간이 걸리고, 로그라이크 덱빌딩 게임을 해 본 플레이어가 경쟁 유희왕을 하던 플레이어보다 더 쉽게 적응하는 편입니다. 이 게임은 일반 유희왕과 많이 다르지만, 시스템에 익숙해지고 런에 맞춰 덱을 더 잘 준비하는 법을 알게 되면 특히 낮은 난이도에서는 훨씬 쉬워진다고 약속합니다. 개인적으로는 지금 밸런스가 딱 좋은 지점에 있다고 생각하지만, 동의하지 않는다면 Discord에서 편하게 말해 주세요. 받는 피드백 하나하나에 정말 감사하고, Discord에서 모든 분께 답장하며 피드백과 제안이 게임에 맞는지 이야기를 나누려고 합니다.',
        '我收到了很多反馈，说游戏太难或太简单。这款游戏确实有学习曲线，有肉鸽卡组构筑游戏经验的玩家通常比来自竞技游戏王的玩家更容易上手。这款游戏和普通的游戏王很不一样，我保证，一旦你熟悉了这些系统，并学会如何更好地为每次冒险准备卡组，它就会变得简单很多，尤其是在较低难度下。我个人认为目前的平衡已经处在一个不错的位置，但如果你不同意，欢迎在 Discord 上提出来。我非常感谢收到的每一条反馈，我会尽量在那里回复每个人，并和大家讨论他们的反馈和建议，看看是否适合加入游戏。',
        '我收到很多回饋，說遊戲太難或太簡單。這款遊戲確實有學習曲線，有 Roguelike 牌組構築遊戲經驗的玩家，通常比來自競技遊戲王的玩家更容易上手。這款遊戲和一般的遊戲王很不一樣，我保證，只要你熟悉這些系統，並學會如何為每次冒險準備好牌組，它就會變得簡單許多，尤其是在較低難度。我個人認為目前的平衡已經處在不錯的位置，但如果你不同意，歡迎在 Discord 上提出。我非常感謝收到的每一則回饋，我會盡量在那裡回覆每個人，並和大家討論他們的回饋和建議，看看是否適合加入遊戲。',
        'وصلتني ملاحظات كثيرة بأن اللعبة صعبة جدًا أو سهلة جدًا. للعبة بالتأكيد منحنى تعلّم، واللاعبون القادمون من ألعاب بناء المجموعات من نوع roguelike يجدونها عادةً أسهل من اللاعبين القادمين من Yu-Gi-Oh! التنافسية. هذه اللعبة مختلفة جدًا عن Yu-Gi-Oh! العادية، وأعدك بأنه بمجرد أن تعتاد على أنظمتها وتعرف كيف تجهّز مجموعاتك بشكل أفضل للجولات، ستصبح أسهل بكثير، خاصةً في مستويات الصعوبة الأدنى. أعتقد شخصيًا أنني وصلت حاليًا إلى توازن جيد، لكن إن كنت لا توافق فلا تتردد في قول ذلك على Discord. أقدّر حقًا كل الملاحظات التي تصلني، وأحاول الرد على الجميع هناك والتحدث عن ملاحظاتهم واقتراحاتهم لمعرفة ما إذا كانت تناسب اللعبة.',
    ),
    R[4]: (
        'Ich bin in der Endphase dieses Spiels, deshalb plane ich nicht, noch viele Relikte hinzuzufügen, um den Pool nicht zu sehr zu verwässern: Es gibt schon fast 400 Relikte im Spiel. Wenn ich aber eine außergewöhnlich gute Idee bekomme, füge ich sie gern hinzu, besonders wenn es um neue fusionierte Relikte oder Schattenrelikte geht. Schick sie mir bitte auf Discord, damit ich sie mir ansehen kann. Außerdem macht die neue Mod-Unterstützung das Hinzufügen von Relikten sehr einfach: Wenn du mehr Relikte willst, füge sie gern selbst hinzu oder probiere den Mod von jemand anderem aus. Der einzige Ort, um Mods zu finden, ist vorerst auch der Discord.',
        'Estoy en la recta final de este juego, así que no planeo añadir muchas más reliquias para no diluir demasiado el conjunto: ya hay casi 400 reliquias en el juego. Dicho esto, si recibo una idea excepcionalmente buena, la añadiré con gusto, sobre todo si es para nuevas reliquias fusionadas o reliquias de las sombras. Envíalas por Discord para que las vea. Además, el nuevo soporte de mods hace que añadir reliquias sea muy fácil, así que si quieres más reliquias, añádelas tú mismo o prueba el mod de otra persona. Por ahora, el único sitio para encontrar mods también es el Discord.',
        "J'arrive aux dernières étapes de ce jeu, donc je ne prévois pas d'ajouter beaucoup plus de reliques, pour ne pas trop diluer le pool : il y a déjà près de 400 reliques dans le jeu. Cela dit, si on me propose une idée exceptionnelle, je l'ajouterai volontiers, surtout s'il s'agit de nouvelles reliques fusionnées ou de reliques de l'ombre. Envoie-les-moi sur Discord pour que je les regarde. Et puis le nouveau support des mods rend l'ajout de reliques très simple : si tu veux plus de reliques, ajoute-les toi-même ou essaie le mod de quelqu'un d'autre. Pour l'instant, le seul endroit pour trouver des mods est aussi le Discord.",
        "Sono nelle fasi finali di questo gioco, quindi non ho in programma di aggiungere molte altre reliquie, per non diluire troppo il pool: ci sono già quasi 400 reliquie nel gioco. Detto questo, se ricevo un'idea eccezionale la aggiungo volentieri, soprattutto se riguarda nuove reliquie fuse o reliquie dell'ombra. Mandamele su Discord così le guardo. Inoltre il nuovo supporto ai mod rende facilissimo aggiungere reliquie: se ne vuoi di più, aggiungile tu stesso o prova il mod di qualcun altro. Per ora, anche l'unico posto dove trovare mod è il Discord.",
        'Estou na reta final deste jogo, então não pretendo adicionar muitas outras relíquias, para não diluir demais o conjunto: já são quase 400 relíquias no jogo. Dito isso, se eu receber uma ideia excepcionalmente boa, vou adorar adicioná-la, principalmente se for para novas relíquias fundidas ou relíquias das sombras. Mande pelo Discord para eu dar uma olhada. Além disso, o novo suporte a mods deixa muito fácil adicionar relíquias: se quiser mais relíquias, adicione você mesmo ou experimente o mod de outra pessoa. Por enquanto, o único lugar para encontrar mods também é o Discord.',
        'このゲームは最終段階に入っているので、レリックのプールを薄めすぎないよう、これ以上たくさん追加する予定はありません。すでにゲームには400近くのレリックがあります。とはいえ、特に良いアイデアがあれば喜んで追加します。新しい融合レリックや影のレリックのアイデアは特に歓迎です。Discordで送ってください。また、新しいModサポートでレリックの追加がとても簡単になったので、もっとレリックが欲しい方は自分で追加したり、他の人のModを試したりしてみてください。今のところ、Modを探せる場所もDiscordだけです。',
        '이 게임은 마무리 단계에 있어서, 풀이 너무 희석되지 않도록 유물을 많이 더 추가할 계획은 없습니다. 이미 게임에는 400개 가까운 유물이 있습니다. 그래도 정말 뛰어난 아이디어가 있다면 기꺼이 추가할 테고, 특히 새로운 합성 유물이나 그림자 유물이라면 더 좋습니다. Discord로 보내 주시면 살펴보겠습니다. 또 새로운 모드 지원으로 유물 추가가 아주 쉬워졌으니, 유물이 더 필요하다면 직접 추가하거나 다른 사람의 모드를 사용해 보세요. 지금은 모드를 찾을 수 있는 곳도 Discord뿐입니다.',
        '这款游戏已接近收尾阶段，为了不让遗物池过于稀释，我不打算再添加很多遗物了：游戏里已经有将近 400 个遗物。话虽如此，如果有特别好的点子，我很乐意加入，尤其是新的融合遗物或暗影遗物。请在 Discord 上发给我看看。另外，新的模组支持让添加遗物变得非常简单，如果你想要更多遗物，可以自己添加，或者试试别人的模组。目前，寻找模组的唯一地方也是 Discord。',
        '這款遊戲已接近收尾階段，為了不讓遺物池過度稀釋，我不打算再加入很多遺物：遊戲裡已經有將近 400 個遺物。話雖如此，如果有特別好的點子，我很樂意加入，尤其是新的融合遺物或暗影遺物。請在 Discord 上傳給我看看。另外，新的模組支援讓加入遺物變得非常簡單，如果你想要更多遺物，可以自己加入，或試試別人的模組。目前，尋找模組的唯一地方也是 Discord。',
        'أنا في المراحل الأخيرة من هذه اللعبة، لذلك لا أخطط لإضافة الكثير من الآثار حتى لا أُضعف مجموعتها كثيرًا: فهناك بالفعل ما يقارب 400 أثر في اللعبة. ومع ذلك، إن وصلتني فكرة جيدة بشكل استثنائي فسأضيفها بكل سرور، خاصةً إن كانت لآثار مدمجة جديدة أو لآثار الظل. أرسلها على Discord لأطّلع عليها. كما أن دعم التعديلات الجديد يجعل إضافة الآثار سهلة جدًا، فإن أردت المزيد من الآثار فأضفها بنفسك أو جرّب تعديل شخص آخر. حاليًا، المكان الوحيد للعثور على التعديلات هو Discord أيضًا.',
    ),
    R[5]: (
        'Spielbare Charaktere werde ich diesem Spiel auf keinen Fall mehr hinzufügen. 36 sind schon eine Menge, und ich bin noch nicht fertig damit, die Balance jedes einzelnen fein abzustimmen. Mit dem Mod Maker und dem Loader ist es aber extrem einfach, eigene Charakterideen ins Spiel zu bringen – probier es aus!',
        'No pienso añadir más personajes jugables a este juego. 36 ya son muchos, y todavía no he terminado de ajustar el equilibrio de cada uno. Dicho esto, el Mod Maker y el cargador de mods hacen que sea facilísimo añadir tus propias ideas de personajes al juego. ¡Pruébalo!',
        "Je ne prévois absolument pas d'ajouter d'autres personnages jouables à ce jeu. 36, c'est déjà beaucoup, et je n'ai pas fini d'ajuster l'équilibrage de chacun d'eux. Cela dit, le Mod Maker et le chargeur de mods permettent très facilement d'ajouter tes propres idées de personnages au jeu, essaie !",
        'Non ho assolutamente in programma di aggiungere altri personaggi giocabili a questo gioco. 36 sono già tanti, e non ho ancora finito di rifinire il bilanciamento di ciascuno. Detto questo, il Mod Maker e il loader rendono facilissimo aggiungere al gioco le tue idee per nuovi personaggi, provalo!',
        'Não pretendo de jeito nenhum adicionar mais personagens jogáveis a este jogo. 36 já é bastante, e ainda não terminei de ajustar o balanceamento de cada um. Dito isso, o Mod Maker e o carregador de mods deixam extremamente fácil adicionar suas próprias ideias de personagens ao jogo, experimente!',
        'プレイアブルキャラクターをこのゲームにこれ以上追加する予定は一切ありません。36人でもすでに多く、まだ一人ひとりのバランス調整も終わっていません。とはいえ、Mod Makerとローダーを使えば自分のキャラクターのアイデアをとても簡単にゲームに追加できるので、ぜひ試してみてください！',
        '플레이 가능한 캐릭터는 이 게임에 절대 더 추가하지 않을 계획입니다. 36명도 이미 많고, 아직 캐릭터마다 밸런스를 세밀하게 조정하는 작업도 끝나지 않았습니다. 그래도 Mod Maker와 로더를 사용하면 자신만의 캐릭터 아이디어를 아주 쉽게 게임에 추가할 수 있으니 꼭 해 보세요!',
        '我绝对不打算再为这款游戏添加可玩角色了。36 个已经很多了，而且我还没有完成对每个角色的平衡微调。话虽如此，有了 Mod Maker 和加载器，大家可以非常轻松地把自己的角色创意加入游戏，快去试试吧！',
        '我絕對不打算再為這款遊戲加入可玩角色了。36 個已經很多了，而且我還沒完成每個角色的平衡微調。話雖如此，有了 Mod Maker 和載入器，大家可以非常輕鬆地把自己的角色點子加入遊戲，快去試試吧！',
        'لا أخطط إطلاقًا لإضافة شخصيات قابلة للعب أخرى إلى هذه اللعبة. 36 شخصية عدد كبير أصلًا، ولم أنتهِ بعد من ضبط توازن كل واحدة منها. ومع ذلك، يجعل Mod Maker والمُحمّل إضافة أفكار شخصياتك الخاصة إلى اللعبة سهلًا للغاية، جرّبهما!',
    ),
}
# Older wording of a reply, taken out of the tables when it changes (user, 2026-12-12: "I forgot to say 'a GX sequel'").
RETIRED = (
    "I'm planning to work on a sequel for this game once I'm finished with v1.0, and then a sequel for that afterwards that covers 5D's and so on.",
)
CTX = 'Dec 12 (survey reveal): 50K survey results page, my replies to the most asked-for things and the community thank-you'


def main():
    added = {}
    for index, lang in enumerate(LANGS):
        path = ROOT / f'data/i18n/ui/{lang}.json'
        table = json.loads(path.read_text(encoding='utf8'))
        fresh = {key: values[index] for key, values in TERMS.items() if key not in table}
        gone = [key for key in RETIRED if key in table]
        for key in gone:
            del table[key]
        if fresh or gone:
            table.update(fresh)
            write_text(path, json.dumps(table, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
        added[lang] = len(fresh)
    catalog_path = ROOT / 'data/i18n/catalog.json'
    rows = json.loads(catalog_path.read_text(encoding='utf8'))
    known = {r['en'] for r in rows}
    fresh = [key for key in TERMS if key not in known]
    gone = [r for r in rows if r['en'] in RETIRED]
    rows = [r for r in rows if r['en'] not in RETIRED]
    for key in fresh:
        rows.append({'group': 'ui', 'en': key, 'kind': 'pattern' if '{0}' in key else 'exact', 'ctx': CTX})
    if fresh or gone:
        write_text(catalog_path, json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    print('added', added, 'catalog rows', len(fresh))


if __name__ == '__main__':
    assert all(len(v) == len(LANGS) for v in TERMS.values())
    main()
