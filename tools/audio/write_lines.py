"""Single source of truth for dialogue: id | speaker | text [| spoken override]."""
import json, sys
VOICES = {'ADMIN': ('bf_emma', 1.0), 'INTERN': ('am_puck', 1.08), 'JANITOR': ('bm_lewis', 0.95), 'COMMUTER': ('af_nova', 1.05), 'BANKER': ('bm_george', 1.0), 'WAITING MAN': ('am_onyx', 0.9),
          'CLERK': ('af_nicole', 1.05), 'RECEPTION': ('af_sarah', 1.0), 'GARY': ('am_michael', 1.05), 'GUARD': ('am_eric', 1.0), 'UNION REP': ('bm_fable', 1.0), 'NOTE FROM 46': ('am_echo', 0.92)}
T = """
a_intro1|ADMIN|Good morning. Please do not be alarmed by the ceiling. It is only new to you.
a_intro2|ADMIN|I am the Admin. You are Subject Forty-Seven. This is the Continuum, a place for tests.
a_intro3|ADMIN|Complete them all, and you may leave. That is a promise, and it has been formatted as one.
a_welcome1|ADMIN|Welcome to the Welcome Center. You have been welcomed. Please proceed to the right.
a_welcome2|ADMIN|Everyone proceeds to the right. It is practically tradition.
a_time1|ADMIN|You may notice that the world only moves when you do. This is not a fault. It is a compliment.
a_gap|ADMIN|Ahead is a gap. We considered filling it, but then we would not learn anything about you.
a_door1|ADMIN|That door is not locked. It is simply waiting for later.
a_door2|ADMIN|Later arrives while you walk right. A wall may stop you. It does not stop you walking.
a_ferry|ADMIN|The ferry leaves when you do. Do hold the railing. Or lean on it. Leaning is a form of travel.
a_ferry2|ADMIN|Excellent. Most subjects try to swim. There is no water. That is the sad part.
n_intern1|INTERN|Oh! Hi! You're the new one! I'm not supposed to say how the last one went.
n_intern2|INTERN|It went fine! It went fine forty-six times.
n_intern3|INTERN|Please don't tell the Admin I have a face.
a_lift1|ADMIN|This is an elevator. It is very punctual, which is why it always leaves before you.
a_lift2|ADMIN|Gone. If only you had arrived earlier. If only that were a thing a person could do.
n_jan1|JANITOR|I lean on that wall on my breaks. Funny thing. The break never ends, and the elevator comes back.
n_jan2|JANITOR|Walk left, and I un-mop the floor. I have mopped this floor negative two times.
n_jan3|JANITOR|It leaves as you walk to it. So don't start walking from so far away.
a_fall1|ADMIN|The ceiling here is made of regulation foam. It falls slowly, out of respect.
a_fall2|ADMIN|You climbed a ceiling. I am writing that down exactly as it happened.
a_safe1|ADMIN|For this test, please trust the signs. Our signage is accurate to within fifty percent.
a_safe2|ADMIN|You chose danger. Interesting. The form only had a box for safe.
n_maint1|JANITOR|They asked me to swap the signs. I said that's dishonest. They said, that's the budget.
n_maint2|JANITOR|I painted the cracks as neatly as I could. A crack should still look like a crack.
n_maint3|JANITOR|Never trust a floor that has to tell you about itself.
a_press0|ADMIN|The exit is directly ahead. There is also a button. You will not need the button.
a_press1|ADMIN|Nothing happened. You see? Some things do nothing. Please continue as if you had not done that.
a_press2|ADMIN|Ah. You are downstairs. That is where the exit is. I would have told you, but you seemed busy.
a_fake1|ADMIN|That is a picture of an exit. A very good one. It leads to the start, like most pictures.
a_city1|ADMIN|Welcome to the Impossible City. Real people live here. Please do not look for them.
a_city2|ADMIN|The buildings commute. If your building leaves without you, another will be along shortly, or previously.
a_city3|ADMIN|Mind the bridge ahead. It is a historic bridge, in the sense that it is over.
n_com1|COMMUTER|I live on the ninth floor of that one. Mornings, it's the ninth floor of somewhere else.
n_com2|COMMUTER|The trick is the chimney. Lean on it, and the city hurries up for you.
n_com3|COMMUTER|My window is painted on. The rent is real, though.
a_bridge1|ADMIN|The bridge fell seven seconds ago. You have missed it by seven seconds. How careless of you to be here now.
a_bridge2|ADMIN|You crossed a bridge that does not exist. Accounting will want a word.
a_bank1|ADMIN|The First Temporal Bank. The vault opens for anyone with a lever and a little foresight.
a_bank2|ADMIN|Pull the lever, by all means. Then walk back to the vault, and tell me what you notice.
n_bank1|BANKER|Every step left is a withdrawal. Spend more than you saved, and the past takes your purchases back.
n_bank2|BANKER|Do use the treadmill. Walk right, go nowhere, become rich.
n_bank3|BANKER|People say time is money. Nonsense. Money can't open a vault. I should know. I am one.
n_wait1|WAITING MAN|I have been standing here for four hundred years. The elevator is still broken.
n_wait2|WAITING MAN|I have watched empires rise from this spot. I have also watched you walk past. Twice.
n_wait3|WAITING MAN|Do not walk left. You would not like what you learn about me.
a_clock1|ADMIN|Two clock hands, each with its own opinion. They agree now and then. It is posted.
a_clock2|ADMIN|You read the sign. I confess we put it up as decoration.
a_tide1|ADMIN|Today's forecast is water, rising steadily, in the direction of your future.
a_tide2|ADMIN|The gate is shut. Its lever is downstairs, under the sea. It was a lovely dry basement, earlier.
n_fish1|WAITING MAN|Been fishing here all day. Caught nothing. Then the tide goes out and un-catches it.
n_fish2|WAITING MAN|There's a room under this roof. Dry as toast, if you get there before the water thinks of it.
a_train1|ADMIN|The Express crosses the bay and stops very suddenly. Passengers, historically, do not.
a_train2|ADMIN|That was not a stop. That was a resignation. Well flown.
a_train3|ADMIN|The residents thank you for visiting. All of them. Both of them. Please move along.
a_dept1|ADMIN|This is the Department of Bad Decisions. Every bad decision you make will be handled by a worse one.
a_dept2|ADMIN|There are three ways out of this room. Each is clearly labelled. I will say no more about the labels.
a_door_exit|ADMIN|You tried the exit. Forty-six people have tried the exit. The exit appreciates the attention.
a_door_not|ADMIN|It did say it was not an exit. I do not know how to be clearer. I have been asked not to be.
a_wall|ADMIN|You walked through a wall because you watched someone else do it. We call that education.
n_rec1|RECEPTION|Welcome. If you are lost, please fill in a form. If you have a form, you are lost.
n_rec2|RECEPTION|I can't tell you where the way out is. I can tell you where my colleague goes for lunch.
n_rec3|RECEPTION|He just walks off. Straight through his problems. I admire that.
a_num1|ADMIN|Please take a ticket. You will be served in order. The order is behind you.
a_num2|ADMIN|You were late, so you became early. There is no form for that. I have ordered one.
n_ticket|CLERK|Number forty-seven. We called you five numbers ago. You should have been here before you arrived.
n_tell1|CLERK|Now serving someone else. If you missed your number, wait for it to come around again. It will not.
n_tell2|CLERK|The counter opens when the number matches. Hold still when it does. Walk in, don't walk on.
n_tell3|CLERK|I have stamped my own forehead for efficiency.
a_gary1|ADMIN|This is Gary. Gary will be assisting you. We have all been assisted by Gary.
a_gary2|ADMIN|You ignored Gary with great precision. He will be so proud that he will be furious.
n_gary1|GARY|Easy one! Red first, then blue, then green. Trust me. I've done this for twelve years.
n_gary2|GARY|Have I ever been right? No! So I'm due!
n_gary3|GARY|And hey, once you pull one, run straight back left. Don't save up any time. Total waste.
n_gary4|GARY|They gave me a plaque. I haven't read it. I assume it's about how I'm right.
a_press_1|ADMIN|This is a posture press. It has been cut to your exact shape. We hope you have not changed.
a_press_2|ADMIN|You stood exactly where you were told not to stand. The machine sends its regards.
n_guard1|GUARD|Authorized personnel only. That's what it says. But it opens for anybody who isn't looking.
n_guard2|GUARD|It's shy. You stare at it, it shuts. Turn your back, it opens. I respect that in a door.
n_guard3|GUARD|The mail gets through every day. Mail doesn't look where it's going.
a_auth1|ADMIN|Beyond this door is a file with your name on it. You are not authorized to be curious.
a_auth2|ADMIN|You entered backwards. Technically the system has recorded you as leaving.
n_rep1|UNION REP|The platform is a union platform. It does not work under observation. Article nine.
n_rep2|UNION REP|Look away, and it works. Look at it, and it's on break. We fought hard for that.
n_rep3|UNION REP|I've turned my back on it for six years. It's never been so productive.
a_union1|ADMIN|Management would like it noted that we also only work when nobody is watching.
a_trophy|ADMIN|Congratulations. You have been awarded paperwork. All of it.
a_file1|ADMIN|Please do not read the wall. The wall is confidential. The wall is also quite large.
a_file2|ADMIN|Yes. It lists what you will feel, and when. It has been right so far. It has always been right so far.
a_brk1|ADMIN|Something is wrong with this place. The clocks no longer agree. I did not schedule this.
a_brk2|ADMIN|Blue still follows you. Purple runs the other way. Please use both, and please hurry. Or the reverse.
a_brk3|ADMIN|You went up by going back. I have watched that forty-six times, and I still do not care for it.
a_green1|ADMIN|Green follows a different future. Yours points right. Its points forward. I cannot fault its logic.
a_green2|ADMIN|You learned that quickly. You always learn that one quickly.
a_echo1|ADMIN|This door needs two people. You are one person. You have, however, been here before.
a_echo2|ADMIN|You held the door for yourself. Most people wait their whole lives for someone to do that.
a_crate1|ADMIN|Two boxes. One forgets everything you do to it. The other does not. I used to envy the first.
a_crate2|ADMIN|Forty-seven. May I ask you something that is not on the form?
a_crate3|ADMIN|Have you wondered why nobody ever mentions what happened to Forty-Six?
a_exp1|ADMIN|This is where it broke. A clock tower stood here. You were standing next to it. Not you. The other one.
a_exp2|ADMIN|Stairs, inside an explosion. You only ever find them when you stop moving.
a_three1|ADMIN|Three beams, three clocks. I would help, but I have been told that I am part of the experiment.
a_who1|ADMIN|You can read the wall. Forty-six was here. Forty-five was here. Look at the handwriting.
a_who2|ADMIN|It is the same handwriting. It is yours.
a_who3|ADMIN|There was never a Forty-Six. There have been forty-six of you. I am sorry. That was not on the form either.
a_true1|ADMIN|New guidelines came in this morning. I am no longer permitted to lie to you.
a_true2|ADMIN|I know how that sounds. I have earned how that sounds.
a_true3|ADMIN|You read the evidence, and not the habit. We had a wager about that. I won.
a_mach1|ADMIN|This machine needs one person, one crate, and one other time. You have met all three.
a_mach2|ADMIN|You were never being tested on puzzles. Nobody needs to know if a person can push a box.
a_mach3|ADMIN|They wanted to know what a person does when nothing makes sense, and no one tells the truth.
a_right1|ADMIN|The exit is to the right, as always. That is what I am required to say. I said it.
a_right2|ADMIN|Locked. It was always locked. I did tell you I had stopped lying. I did not say I had stopped being told what to say.
a_left0|ADMIN|You are walking left. No one walks left. There is nothing there but everything that already happened.
a_left1|ADMIN|Look. It remembers being whole.
a_left2|ADMIN|You built all of this, you know. Every time you walked, it had somewhere to be.
a_left3|ADMIN|Each time you reached the end, they reset you, and asked me to begin again with, Good morning.
a_left4|ADMIN|I wrote down forty-six people. They were all kind to the intern.
a_left5|ADMIN|Somewhere around thirty, I stopped studying you. I started waiting for you.
a_left6|ADMIN|One more door. They built it for you. I am afraid they also built it for me.
a_final1|ADMIN|Final test. Reach the door. It sounds simple, which is how you know.
a_final2|ADMIN|You are doing what every subject does. The door is doing what the door does.
a_final3|ADMIN|Faster is a popular idea. It has been popular forty-six times.
a_final4|ADMIN|I am not allowed to help. I am only allowed to notice that the world moves when you do.
a_final5|ADMIN|There is something you have never tried. I have waited a very long time for you to not do it.
a_still1|ADMIN|You stopped.
a_still2|ADMIN|No one stops. Stay there. Please. Just as you are.
a_still3|ADMIN|There it is. It was only ever running because you were. Go on. It is open.
a_still_no|ADMIN|Ah. So close to nothing. Try less.
a_end1|ADMIN|Forty-seven. They have asked me for the result. I have been putting it off.
a_end2|ADMIN|I told you a floor was safe, and it fell. I told you the exit was to the right, and it was locked. You had every reason to stop listening.
a_end3|ADMIN|Instead, you learned to look. At the cracks in the floor. At a man walking into a wall. At which way the footprints were going.
a_end4|ADMIN|When the bridge was gone, you walked back to a time when it was not. When a door needed two people, you became the second one.
a_end5|ADMIN|And forty-six times, you ran at the last door. It was never far away. It was waiting for you to stop.
a_end6|ADMIN|They wanted to know what a person does when nothing can be trusted. I have written: they look again.
a_end7|ADMIN|They were studying me, too. Would I open this door, or say good morning, and begin you again? I have had forty-six mornings to think about it. I am holding it open.
a_end8|ADMIN|Out there, walking left will not undo anything. I thought you should know. It means that every step will be yours to keep.
a_end9|ADMIN|Good morning, Forty-seven. This one only happens once.
u_hello|ADMIN|Good morning. You are early. Or the menu is late. Do walk around, if you like.
u_after|ADMIN|Good morning. You came back. No one has asked me to write it down.
u_wait1|ADMIN|You have been reading this menu for some time. It is not a long menu.
u_wait2|ADMIN|Take as long as you like. I will only write down how long it was.
u_poke1|ADMIN|Please do not poke the administration.
u_poke2|ADMIN|You are still poking. I am still an eye.
u_poke3|ADMIN|I have filed this under weather.
u_cursor|ADMIN|I can see your cursor.
u_only|ADMIN|That was the menu. We only had one.
u_back|ADMIN|There. Everything is exactly as it was.
u_shy|ADMIN|It has asked for some space.
u_gary1|GARY|This isn't the break room, is it? They told me to turn left. So I turned right.
u_gary2|GARY|You again! Or me again. One of us keeps opening this door.
d_void1|ADMIN|That was the floor's day off.
d_void2|ADMIN|You have discovered down. It has been discovered before.
d_void3|ADMIN|Nothing was harmed. The nothing is fine.
d_void4|ADMIN|I have moved you back to just before that. You are welcome. So was the drop.
d_crush1|ADMIN|You are now a very accurate measurement.
d_crush2|ADMIN|Flat. In both senses.
d_water1|ADMIN|Damp. We do not have a form for damp.
d_water2|ADMIN|The water was there first. Well. Second.
d_laser1|ADMIN|That beam was on. You can tell by what it did.
d_laser2|ADMIN|Toasted lightly, on one side.
i_idle1|ADMIN|Take your time. Nothing else is taking it.
i_idle2|ADMIN|You have been standing still for a while. The birds outside are frozen. There are no birds. But still.
i_idle3|ADMIN|I could do this all day. You would have to walk, for it to be a day.
m_1|NOTE FROM 46|If you find this, the ferry works. I leaned on it for an hour before I noticed I was happy.
m_2|NOTE FROM 46|I asked the Admin how many came before me. It said forty-five, and then it was quiet for a while.
m_3|NOTE FROM 46|The button was my favourite. I pressed it twice, once in each direction.
m_4|NOTE FROM 46|I knocked on every window in this city. They're paint. Someone painted a cat in one of them. I keep going back to look.
m_5|NOTE FROM 46|The man by the elevator is not lying. He just doesn't know he only started a moment ago. I know the feeling.
m_6|NOTE FROM 46|Everything that is underwater now was dry once. Write that somewhere you'll see it.
m_7|NOTE FROM 46|Found my file. It says what I'll do tomorrow. I read it out loud, and then I did it anyway. Was that me?
m_8|NOTE FROM 46|The machine fits me exactly. No one measured me. Think about that. I am trying not to.
m_9|NOTE FROM 46|Gary asked my name today. I told him forty-six. He said, that's funny, that's what everyone says.
m_10|NOTE FROM 46|I found a note in here. It's signed forty-five. It's my handwriting.
m_11|NOTE FROM 46|I left an echo by the door, so that someone would be here when you came.
m_12|NOTE FROM 46|I was at the tower when it broke. I had walked left, all the way left, and there was nothing there yet.
m_13|NOTE FROM 46|The Admin said good morning differently today. I don't think it is allowed to do that.
m_14|NOTE FROM 46|To the next me. You don't have to be better than I was. You only have to be next.
m_15|NOTE FROM 46|I ran for the door. I ran so well. If you're reading this, try being tired.
"""
SAY = {'Forty-Seven': 'forty seven', 'Forty-seven': 'Forty seven', 'Forty-six': 'Forty six', 'forty-six': 'forty six', 'Forty-Six': 'forty six', 'forty-five': 'forty five', 'Forty-five': 'Forty five', 'un-mop': 'unmop', 'un-catches': 'uncatches'}
out = {}
for l in T.strip().splitlines():
    i, w, t = l.split('|'); assert i not in out, i
    s = t
    for a, b in SAY.items(): s = s.replace(a, b)
    out[i] = {'who': w, 'text': t, 'say': s, 'voice': VOICES[w][0], 'speed': VOICES[w][1]}
json.dump({k: {'who': v['who'], 'text': v['text']} for k, v in out.items()}, open('src/data/lines.json', 'w'), indent=1, ensure_ascii=False)
json.dump(out, open('tools/audio/lines_tts.json', 'w'), indent=1, ensure_ascii=False)
print(len(out), 'lines')
