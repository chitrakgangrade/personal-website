// The drawings in "I Went to Buy a Laptop and Ended Up Auditing My Soul". One idea each, taken from a line in the post.
import { BEHIND_A_DESK, BLUE, BOARD, GREEN, GREY, GROUND, HANDS_ON_HIPS, INK, NAVY, PINK, RED, SCREEN, STAND, WHITE, WOOD, YELLOW } from "./kit.mjs";

export default {
  // "It could not keep up with me." A laptop that is slow, so a snail.
  snail(s) {
    s.background(YELLOW); s.ground();
    s.poly([[150, 872], [200, 825], [420, 815], [560, 810], [600, 710], [655, 680], [700, 725], [690, 810], [640, 872]], { w: 12, fill: "#cce09e", closed: true, smooth: true });
    s.line(630, 690, 612, 600); s.line(672, 692, 692, 605); for (const [x, y] of [[610, 585], [696, 590]]) { s.circle(x, y, 22, { w: 8, fill: WHITE }); s.dot(x + 4, y + 5, 8); }
    s.poly([[190, 810], [560, 810], [530, 770], [215, 770]], { fill: GREY, closed: true }); s.poly([[215, 770], [175, 490], [500, 465], [530, 770]], { w: 12, fill: SCREEN, closed: true }); s.poly([[238, 742], [207, 520], [476, 498], [502, 742]], { w: 0, fill: "#dbf2ff", closed: true });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), d = Math.sin(a); s.line(355 + c * 30, 620 + d * 30, 355 + c * 62, 620 + d * 62, 11, `rgba(18,23,15,${.15 + i * .12})`); }
    s.text("one moment", 355, 716, 44); for (const y of [770, 820]) s.line(60, y, 125, y, 7);
    s.man(870, GROUND, HANDS_ON_HIPS, { scale: 1.08, eyes: "half", mouth: "sad", look: [-14, 6] });
  },
  // "As if a committee would convene." It does, and he is all of it.
  committee(s) {
    s.background(PINK); s.rect(290, 20, 500, 225, { w: 12, fill: BOARD }); s.text("ITEM 1", 540, 75, 58, { col: GREEN, face: "brush" }); s.text("Air or mini?", 540, 168, 92, { col: WHITE, face: "brush" });
    for (const [x, eyes, mouth, look] of [[255, "half", "flat", [12, 4]], [540, "dot", "o", [0, 0]], [825, "wide", "wavy", [-12, 4]]]) s.man(x, 908, BEHIND_A_DESK, { eyes, mouth, look });
    s.rect(70, 705, 940, 64, { w: 12, fill: WHITE }); s.rect(110, 769, 860, 148, { w: 12, fill: WOOD });
    for (const [x, t] of [[255, "me"], [540, "me, chair"], [825, "me, against"]]) { s.rect(x - 125, 798, 250, 70, { w: 8, fill: WHITE }); s.text(t, x, 833, 50); }
  },
  // "Interrogating a $20 monthly fee like it had insulted my mother."
  interrogation(s) {
    s.background(NAVY); s.poly([[660, 180], [350, 720], [950, 720]], { w: 0, fill: "#33406b", closed: true });
    s.line(660, 0, 660, 120, 10, WHITE); s.poly([[580, 185], [620, 115], [700, 115], [740, 185]], { w: 11, fill: GREEN, col: WHITE, closed: true }); s.circle(660, 192, 28, { ry: 16, w: 0, fill: YELLOW });
    s.ink = WHITE; s.ground(); s.rect(745, 610, 26, 270, { w: 9, fill: WOOD }); s.rect(610, 770, 150, 26, { w: 9, fill: WOOD }); s.line(625, 796, 625, GROUND, 9); s.rect(405, 705, 170, 20, { w: 9, fill: WOOD }); s.line(425, 725, 425, GROUND, 9); s.line(555, 725, 555, GROUND, 9);
    s.ink = INK; s.poly([[610, 440], [790, 440], [790, 760], [760, 742], [730, 760], [700, 742], [670, 760], [640, 742], [610, 760]], { w: 11, fill: WHITE, closed: true });
    s.text("$20", 700, 495, 84, { face: "brush" }); s.text("a month", 700, 558, 50);
    for (const x of [670, 730]) { s.circle(x, 612, 18, { w: 6, fill: WHITE }); s.dot(x - 5, 614, 7); } s.poly([[674, 662], [688, 654], [700, 666], [712, 654], [726, 662]], { w: 7, smooth: true });
    for (const [x, y] of [[588, 510], [815, 540], [592, 620]]) s.circle(x, y, 9, { ry: 15, w: 0, fill: BLUE });
    s.man(250, GROUND, { ...STAND, la: [60, 100], ra: [50, 75], lean: 14, ll: [-14, -8], rl: [16, 8] }, { scale: 1.02, eyes: "half", mouth: "o", look: [16, 8], hair: false, limbs: WHITE });
    s.bubble("Who sent you?", 290, 95, 330, 235);
  },
  // "I'm told you can't factory reset a person. I checked."
  reset(s) {
    s.background(YELLOW); s.ground();
    s.man(340, GROUND, { ...STAND, la: [-40, -20], ra: [65, -65] }, { scale: 1.25, look: [0, 14], body: (p, hip, sh) => { const y = (hip[1] + sh[1]) / 2; p.rect(-62, y - 56, 124, 112, { fill: WHITE }); p.circle(0, y, 34, { w: 9, fill: RED }); } });
    s.rect(610, 240, 400, 360, { w: 13, fill: WHITE }); s.rect(610, 240, 400, 66, { w: 11, fill: SCREEN }); s.text("Factory reset", 810, 274, 52, { col: WHITE });
    s.text("Nothing", 810, 370, 84, { face: "brush" }); s.text("happened.", 810, 445, 84, { face: "brush" }); s.rect(700, 516, 220, 54, { w: 8, fill: GREEN }); s.text("try again", 810, 543, 46);
  },
};
