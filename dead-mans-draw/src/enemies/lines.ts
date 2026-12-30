/** What they say before, and what they say after. `win` is theirs, `lose` is yours. Said by men and women, to men and women. */
import type { ArchetypeId } from '../types/common';

const say = (s: string): string[] => s.trim().split('\n').map((l) => l.trim());

export const LINES: Record<ArchetypeId, { intro: string[]; win: string[]; lose: string[] }> = {
  drunk: {
    intro: say(`Hold still. Both of you.
      I’ll be right with you. I’m talking to the horse.
      Is it Tuesday? I only fight on Tuesdays.
      I’ve beaten better than you. I forget who.
      Give me a minute. The street is still arriving.
      My hand is steady. It’s the rest that moves.
      I came out for air. You’ll do.
      Do I owe you money, or do you owe me a drink?
      I loaded this. I remember loading something.`),
    win: say(`Did I do that?
      Ha. The other one missed, though.
      Somebody write that down for me.
      I was aiming for the fellow beside you.
      Well. That calls for one. So does everything.
      Sorry. What were we arguing about?
      Told the barman I’d be two minutes.
      You should see me sober. Nobody has.`),
    lose: say(`I felt that one. That’s new.
      Put it on my account.
      Is it raining, or is that me?
      I knew I’d forgotten something. Ducking.
      Tell them I was ahead.
      Best I’ve lain down in years.
      The street’s stopped moving. Thank you.
      Well, that’s me told.`) },
  kid: {
    intro: say(`They said you were taller.
      I’ve been practising on bottles. Bottles don’t look back.
      My mother thinks I’m at the feed store.
      You’re old. You’re all so old.
      After you I’m going to need a better nickname.
      Don’t blink. I was talking to myself.
      I can do this faster than you can say my name.
      I’ve done this loads of times. Twice.
      Everybody remembers who shot somebody.`),
    win: say(`Did you see that? Did anybody see that?
      I wasn’t scared. Ask anybody who wasn’t looking.
      That was you at your best?
      I’m going to need a bigger hat.
      Huh. It’s louder when it matters.
      You can tell people you met me.
      I shut my eyes a bit. Don’t tell.
      Easy. Is my hand supposed to do that?`),
    lose: say(`That’s not how it goes.
      I was faster. I was, though.
      Don’t tell my mother.
      It hurts. Nobody said it hurts.
      Can we go again?
      I only just got the boots.
      Bottles are easier.
      All right. All right. You win.`) },
  outlaw: {
    intro: say(`Nothing personal. I’d have robbed you anyway.
      Signals are for people with time.
      That’s a nice hat. I’ll be careful with it.
      You’re standing between me and a bank.
      I’ve a train to stop at four. Let’s be brief.
      I don’t count to three. Never got that far in school.
      Hands where I can use them.
      Leave the boots now and save us both the noise.
      The law wants me alive. It never asked about you.`),
    win: say(`Fair? Who told you fair?
      Empty your pockets. No? I’ll do it.
      Cheapest bullet I spent all week.
      Should have gone to the bank, like everybody else.
      I’ll take the hat. You’re done with the sun.
      Next time go early. Oh.
      Nobody saw that. Did you see that? Good.
      Eleven cents. You had eleven cents on you.`),
    lose: say(`Somebody had to be better, sooner or later.
      There’s money under the church. I’m not saying which church.
      I went early, and I was still late.
      Should have stuck to banks. Banks don’t draw.
      Take it. It was somebody else’s anyway.
      You don’t look like much from down here either.
      Tell the marshal he still owes me a horse.
      That’s the hat ruined.`) },
  gunslinger: {
    intro: say(`I’ve nothing against you. I just have the time.
      You draw when you like. So will I.
      They say you’re fast. They said it about the last four.
      Stand there. The light’s better.
      No speeches. I’ve heard them all, mostly the first half.
      I charge for this, usually.
      When it rings, one of us goes to supper.
      You’ve good hands. Shame.
      I never learned anything else properly.`),
    win: say(`You were quick. Were.
      Nothing wrong with your draw. Just the end of it.
      Somebody always comes second. There’s only ever two.
      I’ll remember you till about Thursday.
      You watched my eyes. Watch the hand.
      Clean. My compliments to us both.
      It isn’t talent. It’s having nothing else to do.
      Supper, then.`),
    lose: say(`So that’s what it looks like from this side.
      Quick. Good. I’d have hated it to be a slow one.
      I always wondered who.
      You’ll meet one too. Everybody does.
      Clean shot. Thank you for that.
      Don’t let them put a verse on it.
      I heard it before I saw it. That’s fast.
      Well. There it is.`) },
  showman: {
    intro: say(`Ladies and gentlemen, our brave volunteer.
      Watch the left hand. No. The other left hand.
      You’ve seen the poster. Now see the show.
      I do two of these a day, and a matinee on Saturdays.
      Keep your eye on the gun. It likes to be looked at.
      Somebody fetch this one a chair for afterwards.
      I’ve died on better stages than this.
      Don’t be nervous. The audience can smell it.
      For my next trick I need somebody nobody will miss.`),
    win: say(`Thank you. You’re too kind. Too slow, as well.
      And down, and round goes the hat.
      No encores. Look at the state of you.
      They always fall for the second one.
      That’s the finish. Usually there’s a drum.
      You were a wonderful audience.
      Same time tomorrow, with somebody else.
      Nobody clapped. This town.`),
    lose: say(`They’ll want their money back.
      That’s not in the act.
      Did they gasp? Tell me they gasped.
      Good timing. I’d have hired you.
      Bring the curtain down slowly, would you.
      All that practice with the spin.
      Upstaged. In a place like this.
      I had a bow prepared.`) },
  heavy: {
    intro: say(`Go on. Hit me. Everybody gets one.
      I’m in no hurry. I never was.
      They sent for me because the door was stuck.
      You’ll want a bigger gun.
      Small, aren’t you. Everybody’s small.
      I’ve been kicked by better mules.
      Don’t bother with the heart. People have looked.
      I broke the last chair. I’ll stand.
      Get on with it. My supper’s the size of you.`),
    win: say(`Sit down. That’s it. Lie down, then.
      Told you. Bigger gun.
      You knocked. Nobody home.
      I felt that. I did. It was nice.
      Somebody else carry this one. I’ve a bad back.
      Mine will hammer out. Yours won’t.
      You did hit me. Be proud.
      Now I’m hungry.`),
    lose: say(`Mind the boards. I’m coming down.
      Huh. You found the door.
      That one got in.
      You’ll need six men and a wide box.
      First time I’ve looked up at anybody.
      I’ll just sit here a while.
      Tell the blacksmith it nearly held.
      Good. My feet were killing me anyway.`) },
  bountyhunter: {
    intro: say(`Alive pays better. Don’t make me do sums.
      I’ve your poster here. They were kind about the nose.
      Walk in or be carried. I’ve a cart either way.
      Two arms, two legs. We’ll see how many we need.
      I’ve been behind you since Tuesday. You whistle.
      Nothing personal. It’s so much a pound.
      I only need the part with the face on.
      Show me how fast you are. I’ll wait. I’m learning.
      I brought a receipt book.`),
    win: say(`Sign here. Use the other hand.
      Easy now. You’re worth less if you struggle.
      You’re quicker the first time. They all are.
      That’s the rent till spring.
      I said alive. I didn’t say comfortable.
      Mind your head on the cart.
      Don’t bleed on the paperwork.
      You did it the same way twice. Never do it the same way twice.`),
    lose: say(`There’s a poster of me too, you know. It’s a poor likeness.
      The cart’s paid for till Friday. Use it.
      I had you down as slower.
      Who’s paying for me? I’d like to complain.
      Should have charged by the hour.
      Take the ledger. There’s eleven more in it.
      I never did like the work. The travel was nice.
      Alive, I said. It ought to go both ways.`) },
  trickshooter: {
    intro: say(`Hold still. I’m only after the hat.
      Got a coin? No? A button will do.
      I could part your hair from here. It needs it.
      I never kill anybody on purpose. It’s harder than it looks.
      Which finger do you use least?
      I’ll let you keep the boots.
      Stand sideways, please. No? Harder for you, then.
      Nobody pays to see somebody shot. They pay for nearly.
      Pick a card. Don’t move. I’ve picked it.`),
    win: say(`You may keep the hole.
      And you still have all ten. Count them.
      I was being polite for two of those.
      That one’s called the tailor’s bill.
      The hard part is what I missed.
      Straight through the pocket. Lovely.
      Your gun’s over there. And over there.
      Always leave them wanting their hat.`),
    lose: say(`Well. I didn’t call that one.
      Nice shot. Now do it with your eyes shut.
      I should have aimed for something useful.
      Lucky. No, all right. Good.
      You ruin a perfectly good trick by being serious.
      I could have, you know. Twice.
      Put a coin on the stone. I’ll know where to look.
      You didn’t even spin it.`) },
  sheriff: {
    intro: say(`You’ll hear it ring, and then you’ll hear me.
      I’ve read you the law. That was it.
      I won’t go early. I won’t go late either.
      Drop it or use it. The form has a box for both.
      This is my street till somebody says otherwise.
      There’s a cell with a window. Last offer.
      I’ve buried nicer people for less.
      You get one fair chance. It won’t be in the report.
      Stand up straight. This is an arrest.`),
    win: say(`Let the record show I waited.
      Cell four. It has the view.
      You had the same bell I had.
      Somebody fetch the doctor, and somebody fetch the form.
      That’s the law. From here it’s mostly paperwork.
      I missed once in this town. They still bring it up.
      Quiet night after all.
      You could have had the window.`),
    lose: say(`Give the badge to somebody who takes it off at night.
      Put down that I waited for the bell.
      I always meant to clean out that cell.
      Fair. I’ll say that much for it.
      You’ll have to write the report yourself now.
      Look after the street. The pump sticks.
      Fourteen years. The pension’s at fifteen.
      So that’s what the law feels like.`) },
  gambler: {
    intro: say(`Ante up. You already have.
      I never bluff. That was the first one.
      The odds are posted. Nobody reads them.
      I’ve lost bigger pots than you.
      Let’s see what the evening wants.
      You’ve a face like a pair of threes.
      One card, one bullet. It’s a short game.
      I’ve been lucky since breakfast. It has to run out on somebody.
      Sit in. Well, stand in.`),
    win: say(`The house thanks you.
      You should have folded at the hat.
      You read the card. You didn’t read the next one.
      Never chase a loss. Certainly not like that.
      Pay the undertaker. I’ll get the drinks.
      It’s not luck if you do it every night.
      That’s the trouble with all in.
      Another hand? Oh. You’re using that one.`),
    lose: say(`I had a feeling about that card.
      Check my sleeve. Go on. It can’t hurt now.
      Somebody finally called.
      Well played. I’ve said that before, but never lying down.
      And I was ahead for thirty years.
      The deck’s yours. Count it first.
      I’d have bet on you, if they’d let me.
      Cash me out.`) },
  preacher: {
    intro: say(`Take off your hat. You’ll want to be ready.
      This won’t be long. It never is.
      I’ve a funeral at four. Yours is at three.
      Anything to confess? You have until the bell.
      I forgive you. It’s the other thing I can’t help.
      Be still, and it will all be over.
      I’ll say a few words. You needn’t stay for the last one.
      The collection comes after.
      I was a worse sinner than you. It took practice.`),
    win: say(`Amen.
      Go in peace. Go, anyway.
      You interrupted. People do.
      I’ll see you’re put somewhere with shade.
      The sermon was about patience.
      That is that. Let us sing something.
      You’ll be in my prayers. It’s a long list.
      Next Sunday, somebody else.`),
    lose: say(`I had not finished.
      Well. Now I’ll find out.
      Say something over me. Something short.
      I’d marked the page.
      So the text was meant for me.
      No need to kneel. I’ve done it for both of us.
      Leave the hat. I’m known by the hat.
      It’s quieter than I told them.`) },
  veteran: {
    intro: say(`I’ve done this with cannon going off.
      You’ll forgive me if I don’t get excited.
      Somebody your age shot at me once. They were very sorry.
      Stand easy. It goes quicker.
      I’ve been dead twice, on paper.
      I don’t hear so well on that side. It won’t matter.
      No tricks. I’ve seen them. I buried most of them.
      You remind me of a good friend. That’s no luck for either of us.
      My knee says rain. Let’s be done before.`),
    win: say(`That’s how it always goes. Nobody’s fault.
      You stood well. I’ll tell them so.
      Rest. That’s an order, if you like.
      You blinked. Everybody does, the first hundred times.
      I keep hoping to be surprised.
      There was a boy at the river who shot like you.
      Get your boots off. It helps.
      One more. I don’t write them down now.`),
    lose: say(`About time.
      You’d have done all right in the war. I’m sorry to say it.
      Good. I was getting tired of winning.
      Forty years of people missing, and then you.
      Tell the others I’m on my way. They’ll have kept a place.
      Don’t make a habit of it.
      The knee’s stopped hurting. How about that.
      It took a whole army last time, and they didn’t manage.`) },
  duelist: {
    intro: say(`I require only one.
      Choose your spot. I’ve chosen mine.
      My second is unwell. My first will do.
      It’s a question of manners. You haven’t any.
      Every morning for nine years I’ve practised this. Only this.
      Twenty paces is customary. I’m not particular.
      You insulted me. I forget how. It was very rude.
      Please don’t speak. I’m about to be perfect.
      If the first one misses, we shall both be surprised.`),
    win: say(`One. As I said.
      Honour is satisfied. I’m rather hungry.
      Do thank your second. Oh, you came alone.
      That was the whole of my education.
      You may write to me. No, I suppose not.
      Perfect. I’ll never know if I could do it twice.
      It was a very small insult, really.
      There. Now we can be polite.`),
    lose: say(`There is no second lesson. He never taught me a second one.
      I was perfect yesterday.
      I accept your apology.
      So that’s what comes after the first one.
      Write that I was standing up straight.
      You have no form at all. It’s very effective.
      Someone will have to tell my tailor.
      Nine years of mornings. And then this one.`) },
  marksman: {
    intro: say(`Could you step back a little? Further. Further.
      I saw you coming yesterday.
      There’s a fly on your collar. There was.
      I can see what you had for breakfast. That’s too close.
      Wind’s from the left. I’m only talking to myself.
      People look better from a distance.
      I usually do this from a hill.
      You move a lot, for a target.
      Don’t wave. It’s been taken the wrong way before.`),
    win: say(`I allowed a finger for the wind. That was one too many.
      You should have come closer. Nobody thinks of it.
      Same as the last one. An inch to the left.
      You never saw it. That’s the kindest I can do.
      I’ll pace that out later.
      It’s only arithmetic.
      Stay down. I can see for miles.
      There. Smaller already.`),
    lose: say(`I never saw it. That’s the part I mind.
      You were too close. I always say that.
      Must have been the sun.
      That’s good shooting. I’d have liked to measure it.
      I had the wind right. I had everything right.
      Nobody’s ever been this near before.
      Leave me facing the hills.
      Is it getting dark, or getting far?`) },
};
