import type { Cefr } from '../types'

export interface Mcq {
  q: string
  options: string[]
  answer: number
}
export interface GrammarTopic {
  id: string
  level: Cefr
  title: string
  explain: string
  questions: Mcq[]
}

export const GRAMMAR: GrammarTopic[] = [
  {
    id: 'g-present', level: 'A2', title: 'Present Simple vs Present Continuous',
    explain: 'المضارع البسيط للعادات والحقائق (I train every day). المضارع المستمر لما يحدث الآن أو هذه الفترة (I am training now).',
    questions: [
      { q: 'She ___ to the gym every morning.', options: ['go', 'goes', 'is going', 'going'], answer: 1 },
      { q: 'Look! He ___ a book.', options: ['reads', 'read', 'is reading', 'are reading'], answer: 2 },
      { q: 'Water ___ at 100°C.', options: ['boils', 'is boiling', 'boil', 'boiling'], answer: 0 },
      { q: 'I ___ English this year.', options: ['learn', 'am learning', 'learns', 'learned'], answer: 1 },
      { q: 'They ___ coffee.', options: ["doesn't like", "don't like", "aren't like", 'not like'], answer: 1 },
    ],
  },
  {
    id: 'g-past', level: 'A2', title: 'Past Simple',
    explain: 'للأحداث المنتهية في الماضي. الأفعال المنتظمة + ed، والشاذة تُحفظ (go → went). النفي والسؤال بـ did + الفعل الأصلي.',
    questions: [
      { q: 'Yesterday I ___ 20 pages.', options: ['read', 'readed', 'reads', 'am reading'], answer: 0 },
      { q: 'She ___ to Paris last year.', options: ['goes', 'went', 'gone', 'go'], answer: 1 },
      { q: '___ you finish the book?', options: ['Do', 'Did', 'Does', 'Were'], answer: 1 },
      { q: 'He ___ the exam.', options: ["didn't passed", "didn't pass", "not passed", "doesn't passed"], answer: 1 },
      { q: 'We ___ dinner at 8.', options: ['have', 'had', 'haved', 'has'], answer: 1 },
    ],
  },
  {
    id: 'g-future', level: 'A2', title: 'Future: will vs going to',
    explain: 'going to للخطط والنوايا المقررة مسبقاً أو توقع بدليل واضح. will للقرارات اللحظية والوعود والتوقعات العامة.',
    questions: [
      { q: "I've decided. I ___ start running tomorrow.", options: ['will', 'am going to', 'going', 'goes to'], answer: 1 },
      { q: "The phone is ringing. — I ___ answer it.", options: ["'ll", "'m going to", 'am', 'going to'], answer: 0 },
      { q: 'Look at those clouds! It ___ rain.', options: ['will', 'is going to', 'goes to', 'raining'], answer: 1 },
      { q: 'I promise I ___ help you.', options: ['will', 'am going', 'going to', 'helps'], answer: 0 },
      { q: 'What ___ do this weekend?', options: ['will you to', 'are you going to', 'you going to', 'do you will'], answer: 1 },
    ],
  },
  {
    id: 'g-compar', level: 'A2', title: 'Comparatives & Superlatives',
    explain: 'الصفات القصيرة: -er / -est (strong → stronger → the strongest). الطويلة: more / the most. الشاذة: good → better → best.',
    questions: [
      { q: 'This book is ___ than that one.', options: ['interestinger', 'more interesting', 'most interesting', 'interesting'], answer: 1 },
      { q: 'He is the ___ student in class.', options: ['tall', 'taller', 'tallest', 'most tall'], answer: 2 },
      { q: 'My English is ___ now.', options: ['gooder', 'better', 'best', 'more good'], answer: 1 },
      { q: 'Today is ___ day of the year.', options: ['the hotter', 'hottest', 'the hottest', 'most hot'], answer: 2 },
      { q: 'Running is ___ than walking.', options: ['harder', 'more hard', 'hardest', 'the harder'], answer: 0 },
    ],
  },
  {
    id: 'g-perfect', level: 'B1', title: 'Present Perfect vs Past Simple',
    explain: 'المضارع التام (have + p.p.) لتجربة أو نتيجة مرتبطة بالحاضر دون وقت محدد. الماضي البسيط مع وقت محدد (yesterday, in 2020).',
    questions: [
      { q: 'I ___ three books this month.', options: ['read', 'have read', 'has read', 'am reading'], answer: 1 },
      { q: 'She ___ the course in 2022.', options: ['has finished', 'finished', 'have finished', 'finishes'], answer: 1 },
      { q: '___ you ever ___ sushi?', options: ['Did / eat', 'Have / eaten', 'Have / ate', 'Do / eat'], answer: 1 },
      { q: 'I have lived here ___ five years.', options: ['since', 'for', 'ago', 'during'], answer: 1 },
      { q: "He hasn't called ___ Monday.", options: ['for', 'since', 'ago', 'from'], answer: 1 },
    ],
  },
  {
    id: 'g-cond1', level: 'B1', title: 'First & Second Conditional',
    explain: 'الأول (احتمال حقيقي): If + present, will + verb. الثاني (افتراض غير واقعي): If + past, would + verb.',
    questions: [
      { q: 'If you train regularly, you ___ stronger.', options: ['would get', 'will get', 'got', 'get to'], answer: 1 },
      { q: 'If I ___ rich, I would travel the world.', options: ['am', 'was/were', 'will be', 'be'], answer: 1 },
      { q: 'If it rains, we ___ at home.', options: ['stay', 'will stay', 'would stay', 'stayed'], answer: 1 },
      { q: 'What would you do if you ___ the lottery?', options: ['win', 'won', 'will win', 'wins'], answer: 1 },
      { q: 'If I were you, I ___ apologise.', options: ['will', 'would', 'am', 'did'], answer: 1 },
    ],
  },
  {
    id: 'g-passive', level: 'B1', title: 'Passive Voice',
    explain: 'المبني للمجهول: be + past participle. يُستخدم حين يكون الفعل أهم من الفاعل (The book was written in 1936).',
    questions: [
      { q: 'This app ___ by one developer.', options: ['built', 'was built', 'is build', 'has build'], answer: 1 },
      { q: 'English ___ all over the world.', options: ['speaks', 'is spoken', 'is speaking', 'spoken'], answer: 1 },
      { q: 'The results ___ next week.', options: ['will announce', 'will be announced', 'are announce', 'announced'], answer: 1 },
      { q: 'The window ___ yesterday.', options: ['was broken', 'broke by', 'is broken', 'has broke'], answer: 0 },
      { q: 'A new gym ___ in our area now.', options: ['is being built', 'is building', 'builds', 'was build'], answer: 0 },
    ],
  },
  {
    id: 'g-modals', level: 'B1', title: 'Modals of obligation & advice',
    explain: 'must / have to للإلزام، should للنصيحة، don\'t have to = غير ضروري، mustn\'t = ممنوع.',
    questions: [
      { q: 'You ___ smoke here. It is forbidden.', options: ["don't have to", "mustn't", "shouldn't to", 'needn'], answer: 1 },
      { q: 'You look tired. You ___ sleep earlier.', options: ['should', 'must to', 'have', 'ought'], answer: 0 },
      { q: "It's Saturday. I ___ wake up early.", options: ["mustn't", "don't have to", "haven't", "shouldn't to"], answer: 1 },
      { q: 'Drivers ___ wear seat belts.', options: ['must', 'should to', 'has to', 'musts'], answer: 0 },
      { q: 'She ___ work late yesterday.', options: ['must', 'had to', 'has to', 'musted'], answer: 1 },
    ],
  },
  {
    id: 'g-relative', level: 'B1', title: 'Relative Clauses',
    explain: 'who للأشخاص، which للأشياء، that للاثنين (في الجمل المحددة)، where للأماكن، whose للملكية.',
    questions: [
      { q: 'The man ___ lives next door is a doctor.', options: ['which', 'who', 'where', 'whose'], answer: 1 },
      { q: 'This is the book ___ changed my life.', options: ['who', 'which', 'where', 'whom'], answer: 1 },
      { q: 'That is the gym ___ I train.', options: ['which', 'where', 'who', 'that'], answer: 1 },
      { q: 'The student ___ phone rang left the room.', options: ['who', 'whose', 'which', "who's"], answer: 1 },
      { q: 'The habit ___ helped me most is reading.', options: ['that', 'who', 'where', 'whose'], answer: 0 },
    ],
  },
  {
    id: 'g-reported', level: 'B2', title: 'Reported Speech',
    explain: 'عند نقل الكلام يتراجع الزمن خطوة: "I am tired" → He said he was tired. will → would، can → could.',
    questions: [
      { q: '"I am busy." → She said she ___ busy.', options: ['is', 'was', 'has been', 'be'], answer: 1 },
      { q: '"I will call you." → He said he ___ call me.', options: ['will', 'would', 'can', 'is'], answer: 1 },
      { q: '"I can swim." → He said he ___ swim.', options: ['can', 'could', 'may', 'will'], answer: 1 },
      { q: '"Where do you live?" → She asked me where I ___.', options: ['live', 'lived', 'do live', 'did live'], answer: 1 },
      { q: '"Don\'t be late." → He told me ___ late.', options: ["don't be", 'not to be', 'to not', 'no be'], answer: 1 },
    ],
  },
  {
    id: 'g-cond3', level: 'B2', title: 'Third Conditional & Mixed',
    explain: 'الثالث للماضي غير الواقع: If + had + p.p., would have + p.p. (If I had studied, I would have passed).',
    questions: [
      { q: 'If I ___ earlier, I would have caught the bus.', options: ['left', 'had left', 'have left', 'would leave'], answer: 1 },
      { q: 'If she had trained, she ___ the race.', options: ['would win', 'would have won', 'will win', 'had won'], answer: 1 },
      { q: 'We ___ lost if we had used the map.', options: ["wouldn't have", "won't have", "didn't", "hadn't"], answer: 0 },
      { q: 'If I had saved money, I ___ rich now. (mixed)', options: ['would be', 'would have been', 'will be', 'am'], answer: 0 },
      { q: 'If he ___ the warning, he would have stopped.', options: ['saw', 'had seen', 'has seen', 'sees'], answer: 1 },
    ],
  },
  {
    id: 'g-linkers', level: 'B2', title: 'Linking words (contrast, cause, result)',
    explain: 'although / even though + جملة، despite / in spite of + اسم أو -ing، therefore / as a result للنتيجة، due to + اسم للسبب.',
    questions: [
      { q: '___ it was raining, we went running.', options: ['Despite', 'Although', 'Because of', 'However'], answer: 1 },
      { q: '___ the rain, we went running.', options: ['Although', 'Despite', 'Even though', 'So'], answer: 1 },
      { q: 'He trained hard; ___, he won.', options: ['therefore', 'although', 'despite', 'whereas'], answer: 0 },
      { q: 'The match was cancelled ___ bad weather.', options: ['because', 'due to', 'although', 'so'], answer: 1 },
      { q: 'I like reading, ___ my brother prefers games.', options: ['whereas', 'despite', 'therefore', 'because of'], answer: 0 },
    ],
  },
  {
    id: 'g-gerund', level: 'B2', title: 'Gerunds vs Infinitives',
    explain: 'بعض الأفعال يتبعها -ing (enjoy, avoid, finish, keep) وبعضها to + verb (decide, want, hope, plan). وبعضها يتغير معناها (stop doing / stop to do).',
    questions: [
      { q: 'I enjoy ___ in the morning.', options: ['to run', 'running', 'run', 'ran'], answer: 1 },
      { q: 'She decided ___ a new language.', options: ['learning', 'to learn', 'learn', 'learned'], answer: 1 },
      { q: 'Avoid ___ late at night.', options: ['to eat', 'eating', 'eat', 'eaten'], answer: 1 },
      { q: 'He stopped ___ to answer the phone. (he paused)', options: ['walking', 'to walk', 'walk', 'walked'], answer: 0 },
      { q: 'I hope ___ B2 next year.', options: ['reaching', 'to reach', 'reach', 'reached'], answer: 1 },
    ],
  },
]

export interface Reading {
  id: string
  level: Cefr
  title: string
  text: string
  questions: Mcq[]
}

export const READINGS: Reading[] = [
  {
    id: 'r-a2-1', level: 'A2', title: 'A New Morning Routine',
    text: `Omar is twenty-four years old. Last month he decided to change his mornings. Before, he woke up at nine and looked at his phone for an hour. Now he wakes up at six thirty. First, he drinks a big glass of water. Then he walks for twenty minutes near his house. After the walk, he reads ten pages of a book and writes three things he wants to do that day. At first it was difficult, and he felt tired. But after two weeks, he started to feel more energy. "The secret," Omar says, "is to go to bed early. If I sleep late, my morning is a disaster."`,
    questions: [
      { q: 'What did Omar do before he changed his mornings?', options: ['He walked', 'He looked at his phone', 'He read a book', 'He trained'], answer: 1 },
      { q: 'How long does he walk?', options: ['Ten minutes', 'Twenty minutes', 'One hour', 'Thirty minutes'], answer: 1 },
      { q: 'What is his secret?', options: ['Drinking coffee', 'Going to bed early', 'Waking up at nine', 'Using his phone'], answer: 1 },
    ],
  },
  {
    id: 'r-a2-2', level: 'A2', title: 'The Library Card',
    text: `Sara wanted to read more books, but books were expensive for her. One day her friend told her about the city library. It was free! Sara went there on Saturday and got a library card. She could borrow three books for two weeks. The librarian was very kind and helped her choose a short novel and two books about history. Now Sara visits the library every two weeks. She always returns her books on time because she doesn't want to pay a fine. She says the library is the best free gift in her city.`,
    questions: [
      { q: 'Why didn\'t Sara buy many books?', options: ['She didn\'t like reading', 'They were expensive', 'She had no time', 'The shop was far'], answer: 1 },
      { q: 'How many books can she borrow?', options: ['Two', 'Three', 'Five', 'Ten'], answer: 1 },
      { q: 'Why does she return books on time?', options: ['To get a prize', 'To avoid a fine', 'The librarian asks her', 'She reads fast'], answer: 1 },
    ],
  },
  {
    id: 'r-a2-3', level: 'A2', title: 'Water and Your Body',
    text: `About sixty percent of an adult body is water. We lose water every day when we breathe, sweat and go to the toilet, so we need to drink regularly. When you don't drink enough, you can feel tired and get a headache. Many people think they are hungry when they are really thirsty. A simple habit is to keep a bottle of water on your desk. If you exercise or the weather is hot, you need more water than usual. Your body will thank you.`,
    questions: [
      { q: 'How much of an adult body is water?', options: ['About 30%', 'About 60%', 'About 90%', 'About 10%'], answer: 1 },
      { q: 'What can happen if you don\'t drink enough?', options: ['You feel tired', 'You get taller', 'You sleep better', 'Nothing'], answer: 0 },
      { q: 'When do you need more water?', options: ['When it is cold', 'When you exercise', 'At night only', 'Never'], answer: 1 },
    ],
  },
  {
    id: 'r-a2-4', level: 'A2', title: 'Learning to Cook',
    text: `Karim lived with his parents until he was twenty-two. When he moved to a new city for work, he didn't know how to cook. For the first month he ate fast food almost every day. He spent a lot of money and he didn't feel well. Then he watched his mother cook on video calls and wrote down her recipes. He started with simple dishes like eggs, rice and lentil soup. He made many mistakes, but every week he cooked a little better. Now he cooks five days a week and saves money.`,
    questions: [
      { q: 'Why did Karim eat fast food?', options: ['He loved it', 'He couldn\'t cook', 'It was cheap', 'His friends did'], answer: 1 },
      { q: 'How did he learn?', options: ['At a school', 'From his mother on video calls', 'From a book', 'From a friend'], answer: 1 },
      { q: 'What is one result of cooking at home?', options: ['He saves money', 'He gained weight', 'He lost his job', 'He moved again'], answer: 0 },
    ],
  },
  {
    id: 'r-b1-1', level: 'B1', title: 'Why Small Habits Matter',
    text: `Many people try to change their lives with one big decision. They join a gym, buy expensive equipment and promise to train every day. Two weeks later, most of them have stopped. Researchers who study behaviour suggest a different approach: start so small that it feels almost too easy. Instead of promising to run five kilometres, promise to put on your running shoes. Once the action becomes automatic, you can gradually increase it. The idea is that identity changes before results do. Each small action is a vote for the type of person you want to become. Over months, these small votes add up to a significant change that is much harder to lose.`,
    questions: [
      { q: 'What happens to most people who make one big decision?', options: ['They succeed quickly', 'They stop after a short time', 'They buy more equipment', 'They become coaches'], answer: 1 },
      { q: 'What does the text suggest instead?', options: ['Training harder', 'Starting with very small actions', 'Paying a coach', 'Waiting for motivation'], answer: 1 },
      { q: '"Each small action is a vote" means…', options: ['You should vote in elections', 'Actions shape your identity', 'Small actions are useless', 'Others decide for you'], answer: 1 },
    ],
  },
  {
    id: 'r-b1-2', level: 'B1', title: 'The Power of Sleep',
    text: `Sleep is not a waste of time. While we sleep, the brain organises the information we learned during the day and stores important memories. Students who sleep well after studying remember more than students who stay awake all night. Sleep also helps muscles recover after exercise, which is why athletes take it seriously. Most adults need between seven and nine hours. However, the quality of sleep matters as much as the quantity. Bright screens before bed, caffeine in the afternoon and irregular sleeping times can all reduce sleep quality. A regular routine — going to bed and waking up at the same times — is one of the simplest ways to improve it.`,
    questions: [
      { q: 'What does the brain do during sleep?', options: ['Nothing', 'Organises and stores information', 'Forgets everything', 'Burns muscle'], answer: 1 },
      { q: 'Why do athletes care about sleep?', options: ['It helps muscle recovery', 'It is fashionable', 'Coaches force them', 'It reduces appetite'], answer: 0 },
      { q: 'Which is NOT mentioned as harming sleep quality?', options: ['Bright screens', 'Afternoon caffeine', 'Irregular times', 'Reading a book'], answer: 3 },
    ],
  },
  {
    id: 'r-b1-3', level: 'B1', title: 'Fake News and How to Check It',
    text: `Every day we see shocking headlines on social media. Some are true, but many are misleading or completely false. Before you share a story, ask three questions. First, who published it? A well-known source with editors is usually more reliable than an anonymous account. Second, what do other sources say? If a big story is real, several independent outlets will report it. Third, is the headline designed to make you angry or afraid? Strong emotions make us share quickly without thinking. Taking thirty seconds to check can stop false information from spreading.`,
    questions: [
      { q: 'What is the first question to ask?', options: ['Is it funny?', 'Who published it?', 'How long is it?', 'When was it posted?'], answer: 1 },
      { q: 'Why do strong emotions matter?', options: ['They make us share without thinking', 'They help us remember facts', 'They prove the story', 'They are rare'], answer: 0 },
      { q: 'If a big story is real…', options: ['Only one site reports it', 'Several independent outlets report it', 'Nobody reports it', 'It has no headline'], answer: 1 },
    ],
  },
  {
    id: 'r-b1-4', level: 'B1', title: 'Learning from Failure',
    text: `When Lina failed her driving test for the second time, she felt embarrassed and wanted to give up. Her instructor asked her to write down exactly what went wrong. She realised that both times she had panicked at the same roundabout. Instead of practising everything again, she focused on roundabouts for a week, driving through them dozens of times. On her third attempt she passed easily. Lina now uses the same method for other goals: when something fails, she identifies the specific weak point and trains only that. "Failure isn't the end," she says. "It's information."`,
    questions: [
      { q: 'What did the instructor ask Lina to do?', options: ['Give up', 'Write down what went wrong', 'Buy a car', 'Take a break'], answer: 1 },
      { q: 'What was her specific problem?', options: ['Parking', 'Roundabouts', 'Night driving', 'Speed'], answer: 1 },
      { q: 'What does "It\'s information" mean here?', options: ['Failure teaches you what to fix', 'Failure is a secret', 'Failure is final', 'Failure is news'], answer: 0 },
    ],
  },
  {
    id: 'r-b2-1', level: 'B2', title: 'Deliberate Practice',
    text: `It is often claimed that ten thousand hours of practice will make anyone an expert. The researchers whose work inspired that popular idea have pointed out that it is an oversimplification. What matters is not simply the number of hours but the kind of practice. Deliberate practice is focused, uncomfortable and designed to target specific weaknesses, usually with immediate feedback from a coach or from measurable results. A pianist who plays pieces she already knows for hours is enjoying herself; a pianist who isolates the four bars she keeps getting wrong and repeats them slowly is practising deliberately. The implication for learners is clear: track your mistakes, design exercises around them and measure whether they disappear.`,
    questions: [
      { q: 'What do researchers say about the "10,000 hours" idea?', options: ['It is exactly right', 'It is an oversimplification', 'It applies only to music', 'It was never studied'], answer: 1 },
      { q: 'Which is a feature of deliberate practice?', options: ['It is always comfortable', 'It targets specific weaknesses', 'It avoids feedback', 'It repeats what you know'], answer: 1 },
      { q: 'What is the main implication for learners?', options: ['Practise more hours', 'Track and target mistakes', 'Find talent first', 'Only play for fun'], answer: 1 },
    ],
  },
  {
    id: 'r-b2-2', level: 'B2', title: 'Compound Interest',
    text: `Compound interest is often described as interest earned on interest. If you invest 1,000 at a 7% annual return, you have 1,070 after one year. In the second year, the 7% is calculated on 1,070, not on the original 1,000, so growth accelerates over time. After ten years the investment has roughly doubled; after thirty years it is worth over seven times the original amount, without any additional deposits. The same mechanism works against you with debt: unpaid credit-card balances can grow alarmingly fast. The crucial variable is time, which is why financial advisers emphasise starting early, even with small amounts, rather than waiting until you can afford to invest more.`,
    questions: [
      { q: 'Why does growth accelerate?', options: ['Rates rise every year', 'Interest is calculated on a growing balance', 'Banks add bonuses', 'Inflation falls'], answer: 1 },
      { q: 'What happens with unpaid debt?', options: ['It disappears', 'It can grow very fast', 'It stays the same', 'It earns you money'], answer: 1 },
      { q: 'What is the most crucial variable, according to the text?', options: ['The bank', 'Time', 'Luck', 'Currency'], answer: 1 },
    ],
  },
  {
    id: 'r-b2-3', level: 'B2', title: 'Confirmation Bias',
    text: `Confirmation bias is our tendency to search for, interpret and remember information in a way that supports what we already believe. Someone convinced that a particular diet works will notice every success story and dismiss the failures as exceptions. Online, algorithms can intensify the effect by showing us more of what we already agree with. The bias is not a sign of low intelligence; highly educated people are often better at constructing arguments that justify their existing views. Useful counter-strategies include deliberately seeking the strongest version of the opposing argument, asking "what evidence would change my mind?" before examining a question, and discussing ideas with people who think differently.`,
    questions: [
      { q: 'Confirmation bias makes us…', options: ['Seek information that supports our beliefs', 'Change our minds easily', 'Forget everything', 'Trust nobody'], answer: 0 },
      { q: 'What does the text say about intelligent people?', options: ['They never have the bias', 'They can be better at justifying their views', 'They avoid the internet', 'They agree with everyone'], answer: 1 },
      { q: 'Which is a counter-strategy?', options: ['Following more similar accounts', 'Asking what evidence would change your mind', 'Ignoring opposing views', 'Reading only headlines'], answer: 1 },
    ],
  },
  {
    id: 'r-b2-4', level: 'B2', title: 'The Myth of Multitasking',
    text: `Many people pride themselves on their ability to multitask, answering messages while writing a report and listening to a podcast. Yet cognitive scientists argue that, for tasks that require attention, the brain does not really work in parallel; it switches rapidly between tasks, and each switch carries a small cost in time and accuracy. These costs accumulate, so a person who constantly checks notifications may feel busy all day while producing surprisingly little. A practical alternative is time-blocking: allocating uninterrupted periods to a single demanding task, with notifications silenced, followed by short breaks. People who try it often report that they finish important work faster and feel less exhausted.`,
    questions: [
      { q: 'According to scientists, what does the brain actually do?', options: ['Works on tasks in parallel', 'Switches rapidly between tasks', 'Stops working', 'Gets faster with more tasks'], answer: 1 },
      { q: 'What is time-blocking?', options: ['Blocking websites forever', 'Uninterrupted periods for one task', 'Working without breaks', 'Doing three tasks at once'], answer: 1 },
      { q: 'What do people who try time-blocking report?', options: ['More exhaustion', 'Finishing important work faster', 'Missing deadlines', 'Nothing changes'], answer: 1 },
    ],
  },
]

export const ENGLISH_SKILLS = ['Reading', 'Listening', 'Speaking', 'Writing', 'Grammar', 'Vocabulary'] as const

export const CEFR_DESC: Record<Cefr, string> = {
  A1: 'مبتدئ: عبارات بسيطة جداً.',
  A2: 'أساسي: مواقف يومية مألوفة وجمل قصيرة.',
  B1: 'متوسط: فهم النقاط الرئيسية والتعبير عن الآراء ببساطة.',
  B2: 'فوق المتوسط: نقاش مواضيع مجردة بطلاقة معقولة.',
  C1: 'متقدم: استخدام مرن وفعّال للغة في العمل والدراسة.',
  C2: 'إتقان: فهم شبه كامل لكل ما يُسمع أو يُقرأ.',
}
