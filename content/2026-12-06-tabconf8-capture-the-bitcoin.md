---
title: "TABConf 8: Capture the Bitcoin"
description: "The best part of my favorite puzzle hunt was learning while solving. This year, AI agents solved almost everything."
date: 2026-12-06
---

Capture the Bitcoin (CTB) is the puzzle hunt that [Tidwell](https://x.com/miketwenty1) runs at [TABConf](https://tabconf.com). Clues are scattered across web pages, tweets, NFC wristbands and the chain itself, and whoever gets to the end first sweeps the prize.

What I always loved about it is that you learn while you solve. Every stage forces you to go read a BIP you had been ignoring, write a throwaway script, or stare at a raw transaction until it finally makes sense.

# Two years from my couch

I solved the puzzle the last two years without even being there in person (to be fair, I had members of my team attending the conference). After all, I did not have the fucking U.S. visa.

This year was different. Tidwell said he would make it harder. And it was special: it would be the last year of the conference. So I rushed to get my visa. I wanted a hat-trick.

By the time I got there, we already had an arsenal of tools that I had built over the previous years. I have also created challenges myself, and that matters more than it sounds. It is like doing magic. Once you understand how tricks are built, the techniques start to make sense, and you can work out a trick you have never seen before.

# Knowing the magician

Sure enough, I had noticed a pattern. Both previous years had a coin with a txid, and that transaction had an `OP_RETURN` with a link to `tabctb.com`. So I indexed the chain and searched for exactly that domain, trying to get a head start.

But Tidwell is a genius. He also knows magic, so he knows how a heckler behaves. He told me (later) he changed the string this year precisely because he knew I would go looking for it! Honestly, I took that as a compliment.

And nGoline built a Telegram bot that watched a whole bunch of things in real time: OP_RETURNs, Tidwell's posts on X and Nostr, the challenge pages, everything.

In the last two years my deep knowledge of Taproot definitely helped. ([I was the first person to make a Taproot transaction](/2026-06-17-first-bitcoin-taproot-spend-transactions).) I also brute forced stages that were supposed to wait for clues:

![Discord screenshot from the CTB Crew server: a CPU monitor with all 28 cores at 98%, an Elmo on fire GIF, and the terminal output of a brute force that found the valid seed.](/images/ctb-bruteforce.jpg)

*Brute forcing the hints ahead of time for CTB6 (2024).*

![Discord screenshot of the recap channel: an NFC wristband dump with a text record that reads "/wristybusiness", the tabctb.com links it leads to, and a "Capture the Bitcoin" barcode decoded to binary.](/images/ctb-recap-early-page.jpg)

*I got to the next page before Tidwell had even released the hint for CTB7 (2025).*

You can even see how retarded I am about this: I keep a Discord server with a channel for every single step.

And I teamed up with good old friends. In the other years, Narcelio was the one with the really good insights (he is known in the Brazilian community for solving Bitcoin challenges), and Vilela found clues by looking back through the `OP_RETURN`s retroactively.

# This year

I already knew more or less what to expect.

For example, all of this year's speaker announcements had the same art style:

![Six TABConf 8 speaker announcement tweets from Tidwell, all using the same blue and orange card template.](/images/tabconf8-speaker-cards.jpg)

Except one:

![Tidwell's speaker announcement for Andrew Poelstra, drawn in a completely different style: a wizard holding open a cloak full of Codex32 tables, with a small banner that reads "this may be an easter egg BIP93".](/images/tabconf8-poelstra-card.jpg)

And these tweets? lol. None of this is random.

![Tidwell tweet: "ngl witness not affecting the txid really opened up some possibilities."](/images/tidwell-witness-txid.png)

![Tidwell tweet: "Lagrange interpolation"](/images/tidwell-lagrange.png)

It was not enough. Even with incredible people by my side and years of Bitcoin experience, I got obliterated by agents (and a bit of bad luck)!

I have been working with AI for a long time myself. Believe it or not, since GPT-2 was released, and back then it was already being called dangerous 😂. But in these challenges, part of the fun is the manual, handcrafted work, figuring things out with your own hands. My mindset, at first, was still stuck in the old way.

# Recap

**TL;DR:** AI solved almost everything, and some of the other teams did not even know what was happening (I am not going to point fingers here).

I am not going to walk through this year's puzzle in this post. I will add the actual step-by-step later, either written here or as a recording.
