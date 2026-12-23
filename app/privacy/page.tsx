import Link from "next/link";
import { PropArt } from "@/components/Prop";
import "../paper.css";
export const metadata = { title: "Privacy at Two Tins" };
export default function Privacy() { return <main className="letter"><PropArt id="cloud" /><h1>Privacy</h1><p>The short version: your pictures and your rooms are yours. We don't show ads, and we don't sell or share your information for marketing.</p>
  <h2>If you play as a guest</h2><p>Your name, tin, scores, saved pictures and recent rooms stay in your browser on your device. Clearing your browser's data deletes them, and we can't bring them back.</p>
  <h2>In a room</h2><p>Moves, chat, drawings and shared pictures travel to the other people in the room. They're scrambled with a key made from the room code before they leave your device, then passed along by Supabase and by two public relay services, EMQX and HiveMQ. Anyone who has the room code can join, so share it only with people you want there. A copy of the room, including its recent chat, stays in the browser of everyone who was in it so that it can reopen later.</p>
  <h2>Your camera</h2><p>It's off until you press the button to turn it on. In a group photo, turning it on shows the room a small live preview and sends the photo to everyone there. We don't record video, and there's no sound.</p>
  <h2>If you make an account</h2><p>We keep your email, username, display name, bio, tin, friends, invitations, shared albums, time capsules and game stats in a database run by Supabase, on servers in Mumbai, India. Other signed-in people can see your username, name, tin and bio. Only friends can see when you're online, and you can switch that off. Only people in an album can open its pictures.</p>
  <h2>Running the site</h2><p>Vercel hosts the site and Supabase runs accounts. Like any web host, they see technical details such as your IP address.</p>
  <h2>Deleting things</h2><p>You can delete any picture you saved. You can also delete your whole account, with everything stored online, at the bottom of your <Link href="/profile">profile</Link>. Pictures other people have already saved to their own devices stay with them.</p>
  <h2>Questions</h2><p>Send them through the box at the bottom of any page. If you'd like a reply, include a way to reach you.</p></main>; }
