import type { Cefr } from '../types'

// Built-in starter deck written for this app (word | Arabic meaning | example).
// Users add their own words in the personal dictionary; the deck is a starting point, not the limit.
const RAW: Record<'A2' | 'B1' | 'B2', string> = {
  A2: `
achieve|يُحقق|I want to achieve my goals this year.
advice|نصيحة|My coach gave me good advice.
afraid|خائف|She is afraid of the dark.
agree|يوافق|I agree with your idea.
allow|يسمح|My parents allow me to travel alone.
almost|تقريباً|I am almost ready.
already|بالفعل / مسبقاً|I have already finished my homework.
appear|يظهر|A message appeared on the screen.
arrive|يصل|The train arrives at six.
avoid|يتجنب|Try to avoid sugar at night.
borrow|يستعير|Can I borrow your pen?
careful|حذر|Be careful on the road.
choose|يختار|You can choose any book.
compare|يقارن|Compare your results with last week.
complain|يشتكي|He always complains about the weather.
continue|يستمر|Continue reading for ten minutes.
decide|يقرر|I decided to wake up early.
describe|يصف|Describe your best friend.
difference|فرق / اختلاف|What is the difference between them?
difficult|صعب|This exercise is difficult.
during|خلال|I read during the trip.
early|مبكراً|I go to bed early.
enough|كافٍ|I have enough time.
explain|يشرح|Can you explain the rule again?
fail|يفشل / يرسب|If you fail, try again.
famous|مشهور|He is a famous writer.
feel|يشعر|I feel strong today.
finally|أخيراً|Finally, the exam is over.
forget|ينسى|Don't forget your keys.
habit|عادة|Reading is a good habit.
healthy|صحي|Eat healthy food.
hope|يأمل|I hope you are well.
improve|يُحسّن|I want to improve my English.
include|يتضمن|The price includes breakfast.
instead|بدلاً من ذلك|Drink water instead of soda.
journey|رحلة|The journey took three hours.
kind|لطيف / نوع|She is very kind.
lose|يخسر / يفقد|I don't want to lose weight too fast.
mistake|خطأ|Everyone makes mistakes.
necessary|ضروري|Sleep is necessary for health.
notice|يلاحظ|Did you notice the change?
offer|يعرض|They offered me a job.
order|يطلب / ترتيب|I ordered a salad.
patient|صبور|Be patient with yourself.
plan|خطة / يخطط|What is your plan for today?
prefer|يفضّل|I prefer tea to coffee.
prepare|يُحضّر / يستعد|I prepare my bag at night.
probably|على الأرجح|It will probably rain.
promise|وعد / يعد|I promise to call you.
protect|يحمي|Sunscreen protects your skin.
quiet|هادئ|The library is quiet.
reach|يصل إلى|We reached the top of the hill.
ready|جاهز|Are you ready?
reason|سبب|What is the reason for this?
remember|يتذكر|I remember his name.
repeat|يكرر|Repeat the word three times.
rest|راحة / يرتاح|Take a rest after training.
result|نتيجة|The result was great.
save|يوفّر / يحفظ|Save money every month.
several|عدة|I have several books.
share|يشارك|Share your notes with me.
simple|بسيط|The plan is simple.
skill|مهارة|Cooking is a useful skill.
slowly|ببطء|Speak slowly, please.
spend|يقضي / ينفق|I spend an hour reading.
strong|قوي|He is very strong.
succeed|ينجح|You will succeed if you work hard.
suddenly|فجأة|Suddenly, the lights went out.
support|يدعم|My family supports me.
sure|متأكد|Are you sure?
target|هدف|My target is 70 kilograms.
tired|متعب|I am tired after work.
together|معاً|Let's study together.
toward|نحو|Walk toward the door.
try|يحاول|Try one more time.
until|حتى|Wait until I come.
useful|مفيد|This app is useful.
usually|عادةً|I usually train in the morning.
weak|ضعيف|My left arm is weak.
worry|يقلق|Don't worry about it.
`,
  B1: `
ability|قدرة|She has the ability to learn quickly.
accept|يقبل|I accept your apology.
achievement|إنجاز|Finishing the book was a big achievement.
admit|يعترف|He admitted his mistake.
affect|يؤثر على|Sleep affects your mood.
aim|هدف / يهدف|Our aim is to finish by Friday.
attitude|موقف / توجه|A positive attitude helps a lot.
aware|مدرك / واعٍ|Be aware of your spending.
balance|توازن|Find a balance between work and rest.
behaviour|سلوك|His behaviour changed after the course.
benefit|فائدة|Exercise has many benefits.
challenge|تحدٍّ|This month's challenge is hard.
confident|واثق|I feel confident before the exam.
consider|يأخذ بعين الاعتبار|Consider all options before you decide.
consistent|ثابت / منتظم|Consistent effort beats talent.
convince|يُقنع|She convinced me to join the gym.
create|يُنشئ / يخلق|Create a plan for next week.
curious|فضولي|Children are naturally curious.
deal with|يتعامل مع|How do you deal with stress?
decrease|ينخفض / يقلل|Decrease your sugar intake.
develop|يطوّر|I want to develop new skills.
discipline|انضباط|Discipline is doing it even when you don't feel like it.
effort|جهد|It takes effort to change.
encourage|يشجّع|Teachers should encourage students.
environment|بيئة|Your environment shapes your habits.
evidence|دليل|Is there any evidence for this claim?
expect|يتوقع|I expect good results.
experience|تجربة / خبرة|Travel is a great experience.
focus|يركّز|Focus on one task at a time.
goal|هدف|Write down your goals.
gradually|تدريجياً|Increase the weight gradually.
guess|يخمّن|Can you guess the answer?
honest|صادق|Be honest with yourself.
however|ومع ذلك|It was hard; however, I finished.
identify|يحدد / يتعرف على|Identify your weak points.
imagine|يتخيل|Imagine your life in five years.
increase|يزيد|Increase your reading time.
influence|تأثير / يؤثر|Friends have a strong influence on us.
instead of|بدلاً من|Walk instead of taking the car.
knowledge|معرفة|Books are a source of knowledge.
manage|يدير|He manages his time well.
measure|يقيس|Measure your progress every week.
mention|يذكر|She mentioned your name.
mind|عقل / يمانع|Do you mind if I sit here?
motivation|دافع / تحفيز|Motivation comes and goes.
opinion|رأي|In my opinion, it's a good idea.
opportunity|فرصة|This job is a great opportunity.
patience|صبر|Learning a language needs patience.
persuade|يُقنع|He persuaded me to stay.
physical|جسدي|Physical health matters.
pressure|ضغط|I work well under pressure.
prevent|يمنع|Stretching can prevent injuries.
progress|تقدم|I'm making progress in English.
purpose|غرض / هدف|What is the purpose of this meeting?
realise|يدرك|I realised I was wrong.
reduce|يقلل|Reduce screen time before bed.
regular|منتظم|Regular exercise is important.
rely on|يعتمد على|You can rely on me.
require|يتطلب|This job requires patience.
respect|احترام|Show respect to others.
responsible|مسؤول|I am responsible for my choices.
routine|روتين|My morning routine takes 30 minutes.
schedule|جدول|Check your schedule for tomorrow.
solution|حل|We need a solution quickly.
specific|محدد|Set specific goals.
strength|قوة / نقطة قوة|Know your strengths.
stress|توتر|Exercise reduces stress.
suggest|يقترح|I suggest we start now.
survive|ينجو|Few plants survive in the desert.
tend to|يميل إلى|I tend to sleep late.
track|يتتبّع|Track your calories daily.
weakness|نقطة ضعف|Patience is my weakness.
willing|مستعد / راغب|Are you willing to try?
wisdom|حكمة|Wisdom comes with experience.
worth|يستحق|The book is worth reading.
`,
  B2: `
abandon|يتخلى عن|Never abandon your goals.
accomplish|يُنجز|We accomplished the task early.
accurate|دقيق|The data must be accurate.
acknowledge|يُقرّ بـ|She acknowledged her mistake.
adapt|يتكيف|Humans adapt to change.
adequate|كافٍ / ملائم|Get adequate sleep.
advocate|يدعو إلى / مناصر|He advocates healthy eating.
ambiguous|غامض / ملتبس|The question was ambiguous.
analyse|يحلل|Analyse the results carefully.
anticipate|يتوقع / يستبق|Anticipate problems before they happen.
apparent|ظاهر / واضح|There was no apparent reason.
assess|يقيّم|Assess your progress monthly.
assumption|افتراض|Challenge your assumptions.
bias|تحيّز|We all have cognitive biases.
coherent|متماسك / مترابط|Write a coherent argument.
commitment|التزام|Success requires commitment.
comprehensive|شامل|A comprehensive plan.
concept|مفهوم|The concept is easy to understand.
conclude|يستنتج / يختتم|What can we conclude from this?
consequence|عاقبة / نتيجة|Every choice has consequences.
considerable|كبير / معتبر|It took considerable effort.
contradict|يناقض|The facts contradict his story.
convey|ينقل / يوصل|Words can convey emotions.
crucial|حاسم / بالغ الأهمية|Sleep is crucial for recovery.
deliberate|متعمد / مدروس|Deliberate practice builds skill.
demonstrate|يُثبت / يوضح|Demonstrate what you learned.
derive|يستمد / يشتق|We derive energy from food.
distinguish|يميّز|Distinguish facts from opinions.
efficient|فعّال / كفء|An efficient workout saves time.
eliminate|يقضي على / يزيل|Eliminate distractions.
emphasise|يؤكد على|He emphasised the main point.
enhance|يعزز|Reading enhances vocabulary.
estimate|يقدّر / تقدير|Estimate your daily calories.
evaluate|يُقيّم|Evaluate each option.
evolve|يتطور|Languages evolve over time.
excessive|مفرط|Avoid excessive spending.
exhausted|منهك|I was exhausted after the race.
explicit|صريح / واضح|Give explicit instructions.
feasible|ممكن التنفيذ|Is the plan feasible?
fluent|طليق|She is fluent in three languages.
fundamental|أساسي / جوهري|Fundamental principles of finance.
genuine|حقيقي / صادق|A genuine interest in learning.
hypothesis|فرضية|Test your hypothesis.
implement|ينفّذ|Implement the new system today.
implication|دلالة / تبعة|What are the implications?
inevitable|حتمي|Mistakes are inevitable.
infer|يستنتج|What can you infer from the text?
initiative|مبادرة|Take the initiative.
insight|بصيرة / فهم عميق|The book gave me new insights.
integrity|نزاهة|A leader needs integrity.
interpret|يفسّر|How do you interpret this chart?
justify|يبرّر|Can you justify your decision?
maintain|يحافظ على|Maintain your weight.
negotiate|يتفاوض|Negotiate a better price.
objective|موضوعي / هدف|Try to be objective.
obstacle|عقبة|Overcome every obstacle.
outcome|نتيجة / حصيلة|The outcome was positive.
perceive|يدرك / يرى|How do others perceive you?
persistent|مثابر|Persistent people succeed.
perspective|منظور|See it from another perspective.
pursue|يسعى وراء|Pursue your dreams.
reluctant|متردد / غير راغب|He was reluctant to speak.
resilient|مرن / صامد|Resilient people recover quickly.
resolve|يحل / عزيمة|Resolve the conflict calmly.
restrain|يكبح|Restrain your anger.
significant|مهم / ملحوظ|A significant improvement.
sophisticated|متطور / معقد|A sophisticated strategy.
sustain|يحافظ على / يديم|Sustain your energy all day.
tendency|ميل / نزعة|A tendency to procrastinate.
thorough|شامل / دقيق|Do a thorough review.
undermine|يقوّض|Lack of sleep undermines progress.
vague|مبهم|Avoid vague goals.
valid|صالح / سليم|That's a valid point.
verify|يتحقق من|Always verify your sources.
vulnerable|ضعيف / معرّض|Feeling vulnerable is human.
whereas|في حين|I like tea, whereas she likes coffee.
widespread|منتشر|A widespread belief.
yield|يُنتج / يُسفر عن|Hard work yields results.
procrastinate|يماطل / يسوّف|Stop procrastinating and start now.
`,
}

export interface VocabSeed {
  word: string
  meaning: string
  example: string
  level: Cefr
}

export const BUILTIN_VOCAB: VocabSeed[] = (Object.keys(RAW) as ('A2' | 'B1' | 'B2')[]).flatMap((level) =>
  RAW[level]
    .trim()
    .split('\n')
    .map((line) => {
      const [word, meaning, example] = line.split('|')
      return { word: word.trim(), meaning: meaning.trim(), example: example.trim(), level }
    }),
)
