---
title: "SHRINCS tutorial"
description: "SHRINCS is the hash-based signature scheme behind a proposed Bitcoin cryptography upgrade. Here's how it's built, from Lamport and Winternitz to FORS and hypertrees."
date: 2026-12-08
---

This post is a tutorial on SHRINCS, a hash-based signature scheme designed for Bitcoin, but before anything: you should read conduition's [Hash-Based Signature Schemes for Post-Quantum Bitcoin](https://conduition.io/cryptography/quantum-hbs/) instead. It's waaay better written than this. I'm writing this one for myself, like every post on this blog lol. I'm not a mathematician, just a nerd who wanted to understand how it works.

In December 2026, a group of Bitcoin developers published a [design for a Bitcoin cryptography upgrade](https://delvingbitcoin.org/t/design-for-a-bitcoin-cryptography-upgrade/3338) with SHRINCS as "the cornerstone" of a new output type. The other half of that design is P-521, which I might cover in a separate post.

All numbers in this post come from the [SHRINCS specification](https://github.com/SHRINCS/shrincs-bip) by conduition, Ethan Heilman, Mikhail Kudinov, Oleksandr Kurbatov, Jonas Nick and remix7531. The spec is still a draft, so they may change.

# 1. Hash-based building blocks

## 1.1. Introduction

Hash-based signatures only need the hash function to be preimage resistant (given $y$, you can't find $x$ with $H(x) = y$) and second-preimage resistant (given $x$, you can't find another $x'$ with the same hash).

Quantum computers don't do much against those. Grover's algorithm brings a preimage search from $2^k$ down to about $2^{k/2}$ steps, and a longer output compensates for it. Bitcoin also already depends on SHA256 for proof of work, txids and Merkle trees, so signing with it doesn't add a new assumption.

Each of the following sections ends with a SageMath snippet that builds on the previous ones, so you can paste them in order into [SageCell](https://sagecell.sagemath.org/).

## 1.2. Lamport: one-time signatures from a hash

The simplest hash-based signature signs one bit. Pick two random secrets $s_0, s_1$ and publish $(H(s_0), H(s_1))$. To sign bit $b$, reveal $s_b$. The verifier hashes it and compares with the matching half of the public key.

![Lamport signature diagram: the private key is two lists of 256 random values, RanA and RanB, each hashed with SHA-256 into the 512 public key values. The message is hashed with SHA-256, and each bit of the hash picks the RanA value (bit 0) or the RanB value (bit 1) at that position for the signature.](/images/asecuritysite-lamport.webp)

*Lamport signature, from [asecuritysite.com](https://asecuritysite.com/hash/lamport).*

Lamport's scheme does this 128 times to sign a 128-bit digest. That costs a 16-byte preimage per bit, and the key can only be used once: sign two different messages and both secrets are out for every bit where they differ, so anyone can combine them into a signature for a third message.

```python
import hashlib, os

def H(x):
    return hashlib.sha256(x).digest()[:16]

def bits(m):
    d = H(m)
    return [(d[i // 8] >> (7 - i % 8)) & 1 for i in range(128)]

def lamport_keygen():
    sk = [(os.urandom(16), os.urandom(16)) for _ in range(128)]
    pk = [(H(s0), H(s1)) for s0, s1 in sk]
    return sk, pk

def lamport_sign(sk, m):
    return [sk[i][b] for i, b in enumerate(bits(m))]

def lamport_verify(pk, m, sig):
    return all(H(s) == pk[i][b] for i, (s, b) in enumerate(zip(sig, bits(m))))

sk, pk = lamport_keygen()
sig = lamport_sign(sk, b"hello")
print(lamport_verify(pk, b"hello", sig))  # True
print(lamport_verify(pk, b"bye", sig))  # False
print(len(sig) * 16)  # 2048 bytes
```

[Click here to run on SageMath](https://sagecell.sagemath.org/?z=eNp9Uc1qg0AQvvsUQ0rLbLFJDG0qgeRY8gC9LRIUN7q4_rCjpfbpOxtN0FC6F1nn-53VZVPbFvKYcqMTH2ryvFSd4YjfYucBH6vazlZXxJLyePO25eky1ZmiFoXcBdtoYCW6JSxHYgp7linFVEViKjWsVhBGcDgAvsMLaHiEUAh4ggDOteW7rsDGVaYw2IRilDbxJempUH2mKhw9qGATiTUtO2akdYnBVrgW07u4yJ7uZR2_GfhHpDXT-BOMaFr7QIGjUBFNG1DhM2ueiXRWoRuU851JKqSOZBINvXxInKCqulLZuFU4ruu-4pey-txj4wQ5hc7mqrExLrCA_Z6TzA2Q2ETMXX50gyziX1-Hj-cNNbj8_V49hk5-36oli1wZUy-E11hdtfhH2CtkyCwAHuDTduo_QtKrKfwjNnTDcxo3gGfgN3TTzfo1hKRvFf0CnkfSsA==&lang=sage&interacts=eJyLjgUAARUAuQ==){.sage-run}

Background: [Constructing Digital Signatures from a One Way Function](https://lamport.azurewebsites.net/pubs/dig-sig.pdf) (Lamport, 1979).

## 1.3. Winternitz: trading size for hashing

Winternitz signatures (WOTS) sign several bits per secret using hash chains. With Winternitz parameter $w = 16$, each secret $s$ starts a chain of 16 positions, one for each 4-bit digit:

$$
s = H^0(s) \to H^1(s) \to H^2(s) \to \cdots \to H^{15}(s) = \text{tip}
$$

The public key is (the hash of) all the tips. To sign a 4-bit digit $d \in \{0, \ldots, 15\}$, reveal $H^d(s)$. The verifier hashes it $15 - d$ more times and checks that it lands on the tip.

![Winternitz one-time signature diagram: 32 private key values are each hashed 256 times to get the 32 public key values. The message's SHA-256 hash is split into 32 8-bit values N1 to N32. The signature reveals each Priv value hashed 256 minus N times, and the signature check hashes it N more times and compares with the matching Pub value.](/images/asecuritysite-winternitz.webp)

*Winternitz signature, from [asecuritysite.com](https://asecuritysite.com/merkle/merkle_sig).*

A 16-byte digest has 32 four-bit digits, so 32 chains and 32 × 16 = 512 bytes of signature, against 2048 for Lamport.

Note that anyone who sees $H^d(s)$ can compute $H^{d+1}(s)$, so a forger can increase any digit of a signed message. WOTS prevents this with a checksum $\sum (15 - d_i)$, signed with a few extra chains. Increasing a message digit decreases the checksum, and decreasing a checksum digit would require inverting the hash.

```python
def chain(x, n):
    for _ in range(n):
        x = H(x)
    return x

def digits(m):
    d = H(m)
    ds = [x for b in d for x in (b >> 4, b & 15)]
    c = sum(15 - x for x in ds)
    return ds + [c >> 8, (c >> 4) & 15, c & 15]

def wots_keygen(n=35):
    sk = [os.urandom(16) for _ in range(n)]
    pk = H(b"".join(chain(s, 15) for s in sk))
    return sk, pk

def wots_sign(sk, m):
    return [chain(s, d) for s, d in zip(sk, digits(m))]

def wots_pk_from_sig(sig, m):
    return H(b"".join(chain(s, 15 - d) for s, d in zip(sig, digits(m))))

sk, pk = wots_keygen()
sig = wots_sign(sk, b"hello")
print(wots_pk_from_sig(sig, b"hello") == pk)  # True
print(wots_pk_from_sig(sig, b"bye") == pk)  # False
print(len(sig) * 16)  # 560 bytes: 32 message chains + 3 checksum chains
```

[Click here to run on SageMath](https://sagecell.sagemath.org/?z=eNp9k9uOmzAQhu95ilGqVnZLsyEJaRQpe1nlAXqHogiCQ1yOYkhL-vQdY8NiNlnfYPD8_xz8IfOqrBu4hnjNZORCiY4TiwscWMt3DtCqRXOriz5ijtdw6W_odB7LRGDDeLDzNketimSDLDfCGPZkk_OxS8DiQMLLC2yP8PoK7Ad8BwmfYcs5fAEPLmVN77KAOiwSwbzllhvrLOwqPaXinoiCmRyYUpKAlTi_kSIuc-ZtuOpi_M4729PUVukrrT8wXJCMHp6JxoUL6CkJpsdxB5i6pLJrQpkUTB3k9swCTAN5DKKj7suFSBmK4paLOmwEM-OatvhH1PJyZ5UypCpkYruGWaYK5rDfUyV2AoaUhNtZ_smKkYnb3w4tx9FtUPPTuToUOvo8tBbNriLLyhl3qloWDXtQbB-ia-YAn-BXfRMfCaK7GIf_DDMc4qkadQBfge5QnS4X6y1E90YYRs_XUBasdaEwA5pcc_9ZrbaDsbVgbLUNcfwU2xgVH23n3F1e3G1btWWRQnitbpXQ9Q1RZxLgjbjzCe32LTpGKzcZf4PgrBy2dG3dZt39A75LHuppqPhbNtjfTrFf-Rb5NujvBzCi_MCi2Wz-u6SR6cERKlS1pl2Dzvkz0rsinmI--MXGjnbKsSOP4ocJ83FPVXq61GWubDWfE9vHBdNUH2VR-rc0FuHjAfZ42_1M2X5c3hClf7wp389ECvGx5GPG_c1CI76D1RJygRgmQpOuiFnRVpxTAsx8-w8Q07Y8&lang=sage&interacts=eJyLjgUAARUAuQ==){.sage-run}

Background: [A Certified Digital Signature](https://doi.org/10.1007/0-387-34805-0_21) (Merkle, 1989), where Winternitz's idea first appeared, and [W-OTS+](https://eprint.iacr.org/2017/965) (Hülsing, 2013).

## 1.4. WOTS+C: replace the checksum with grinding

WOTS+C drops the checksum chains. Instead, the signer looks for a message digest whose digits add up to a fixed constant:

$$
\sum_{i=1}^{32} d_i = 240
$$

The message is hashed together with a 2-byte counter, and the signer tries counters $0, 1, 2, \ldots$ until the sum matches. With a fixed sum, increasing one digit means decreasing another, which a forger can't do.

$240$ is the mean of 32 uniform digits in $[0, 15]$, so it is the most likely sum, but a random digest still only hits it about 1.5% of the time. The signer needs about 66 tries on average, and the signature carries a 2-byte counter instead of the checksum chains. According to the spec, the chance of running out of all $2^{16}$ counters is below $2^{-1450}$.

$$
P = \frac{\#\{(d_1, \ldots, d_{32}) \in [0, 15]^{32} : \sum d_i = 240\}}{16^{32}} \approx 0.0152 \qquad \frac{1}{P} \approx 66
$$

Note that verification doesn't compare the signature with a public key. It recomputes the public key from the signature, and that result is checked against a Merkle root (see 1.5).

```python
def wotsc_digits(m, ctr):
    d = H(ctr.to_bytes(2, "big") + m)
    return [x for b in d for x in (b >> 4, b & 15)]

def wotsc_sign(sk, m):
    for ctr in range(2**16):
        ds = wotsc_digits(m, ctr)
        if sum(ds) == 240:
            return ctr, [chain(s, d) for s, d in zip(sk, ds)]

def wotsc_pk_from_sig(sig, m):
    ctr, chains = sig
    ds = wotsc_digits(m, ctr)
    if sum(ds) != 240:
        return None
    return H(b"".join(chain(s, 15 - d) for s, d in zip(chains, ds)))

sk, pk = wots_keygen(32)
sig = wotsc_sign(sk, b"hello")
print(sig[0])  # 15, the first counter that hits 240 for "hello"
print(wotsc_pk_from_sig(sig, b"hello") == pk)  # True
print(2 + len(sig[1]) * 16)  # 514 bytes
```

[Click here to run on SageMath](https://sagecell.sagemath.org/?z=eNqdlktvm0AQx-98iqmrVrsJdQx-1IrkHKuceuoNIYvHGm95WSxucT99Zx-2F2KStFwM7Mx__jP7W2ReHuqmhX0k9gWPXaiF46RsB8-ko48O4NWw9thU54ip2Ef-coWr05RnTLSEBo_eKtRZMW8FKU1iChuUKamtEpA04PDwAOsQnp6AfIUvwOETrCmFz-DBrm7wmVfQRFXGiOevqZEuIuV0m7NTxipiaogciwSkFtMjZqR1SbwVlV3Yz1TJboeyMv-g85-JmGEa_ngmWsxcEJ5MEXlodyByF7P6ngTPKiIXyv7MApEHPAziUPflQiwFWXUsWRO1jJhxDVv8xRq-O5GDFEQXPOurRkUhDVPYbNBJvwARWIT2q_zhB4Ii7nl38HIc3QY2P5yrg6HW60tr8WTPiqKeUOfQ8KolN8yeQ7RnCvARfjRH9lpCfGJ2-LeoEJd4dCMX4A5wD-WqP1usIT61zDCa7CNekc6FygxosM3n1_LqFIxdD8ZOyyDHo9imQvLRKWW1eam67eQtiSXCC7mriO7SEJVggjgid0tEu7tGp6JXG4XvIUikwhq3Td0s1BlYuqghfw0Vv-tWnHen2syXPfL7oL8cgEX5M4knk-nPGkemB4eooGtNuwad0jHSlYlRzC96qZHDO6moyMP4y4Sp3dMh3-6aupSyms-B7G3DONVbVWT-tUyPcHuAZ7z7_QzZvm3vEqUP3pDvsSSJuJ3yOuPL1Uwj_ghzH0omRJQxTbokZo63LMkRMPPuOs9ke-4fAWqbHs34PG3rrRImvguTmGdo6h4GX-f3gm4VfQGFTMN6Vwr9uzts7noU1Zm65fgSwXfqCKX6G-cvZtdkyy2muO9gT_T9jlKn5MygN_KT5Lxt1jL6YWDUmPxeV-x_odZmVAujQM99G-lknGlcCGahYkx-Yto9gx1vRAtJfaxa1uCbCP8HYIeyD-XFKFh8J_98KnyEzFAeeKENurfQoP8FV3-Fqw==&lang=sage&interacts=eJyLjgUAARUAuQ==){.sage-run}

Background: [SPHINCS+C: Compressing SPHINCS+ With (Almost) No Cost](https://eprint.iacr.org/2022/778) (Kudinov, Hülsing, Ronen and Yogev).

## 1.5. Merkle trees: from one-time to many-time

XMSS (eXtended Merkle Signature Scheme) turns one-time keys into a reusable key. Generate $2^h$ one-time keys, put their public keys as leaves of a Merkle tree, and publish the root. A signature contains the leaf index, a one-time signature with that leaf's key, and the authentication path ($h$ sibling hashes, 16 bytes each). The verifier recomputes the leaf from the one-time signature, hashes up the path and compares with the root.

![Merkle signature diagram: four one-time keys, Key1 to Key4, are hashed into the leaves Hash1 to Hash4. Pairs of leaves are hashed into Hash12 and Hash34, and those into the root Hash1234, which is the public key. Bold arrows mark the path from Key3 up to the root.](/images/asecuritysite-merkle.webp)

*Merkle signature, from [asecuritysite.com](https://asecuritysite.com/merkle/merkle_sig).*

The signer must never use the same leaf twice, so it has to remember which leaves it already used. That is the state, and XMSS is a stateful scheme. Restoring a wallet from a backup or running the same key on two devices can lead to leaf reuse and a forgeable key.

```python
def merkle_levels(leaves):
    levels = [leaves]
    while len(levels[-1]) > 1:
        l = levels[-1]
        levels.append([H(l[i] + l[i + 1]) for i in range(0, len(l), 2)])
    return levels

def auth_path(levels, idx):
    path = []
    for level in levels[:-1]:
        path.append(level[idx + 1 if idx % 2 == 0 else idx - 1])
        idx //= 2
    return path

def root_from_path(node, idx, path):
    for sib in path:
        node = H(node + sib) if idx % 2 == 0 else H(sib + node)
        idx //= 2
    return node

def xmss_keygen(h):
    keys = [wots_keygen(32) for _ in range(2**h)]
    levels = merkle_levels([pk for _, pk in keys])
    return (keys, levels), levels[-1][0]

def xmss_sign(sk, idx, m):
    keys, levels = sk
    return idx, wotsc_sign(keys[idx][0], m), auth_path(levels, idx)

def xmss_root_from_sig(sig, m):
    idx, ots, path = sig
    leaf = wotsc_pk_from_sig(ots, m)
    return leaf and root_from_path(leaf, idx, path)

sk, root = xmss_keygen(4)
sig = xmss_sign(sk, 5, b"hello")  # never sign with leaf 5 again
print(xmss_root_from_sig(sig, b"hello") == root)  # True
print(xmss_root_from_sig(sig, b"bye") == root)  # False
```

[Click here to run on SageMath](https://sagecell.sagemath.org/?z=eNqdVk1z4zYMvftXoO5sh4oVx1bs1JOZ5NjJqafeNB6PZNEWa314RDlx-usLgJREKdbutr5YIoGHB_ABosrPZVVDGuk0U7EPpZ5MEnmAN3H1nieAv0rWl6poLOY6jYL1E-7OE3WUuhZe-Lx82hqvWNVa5NYxgReEyT0XJRRJqODhATZbeH0F8Tvcg4JvsPE8-A2WcCgrfFcFVFFxlGIZbDwLnUXMdHeSn0dZCBtDnzBIKEo9v6BHUuZi-eRRFu67x7C7ISz5n43_m9ALdMO_pbXWCx_0klz0aetmoE8-evU5aXUsBG3k_ZqF-hSqbRhvTV4-xAQoi0suq6iWwpZrmOK7rNThU5wJEFmoYx81yjIi7MHLCzLpBxAag3j9KP-os0AQvzkd_E0mJg1MfljXCZo6y21q8TSVWVZOvcm5UkUtbpBtTAxnD-BX-Ku6yO85xJ_SNf8jynRrj2xoA-4Az5B2g8VqA_FnLa1G92mkCnH1obAFGhxzs0y_K4vx2hPj1cCgjkdlm2jSx5WR-fASfrzSo4hJwis6VZTu2ipqjw76grpbo7SvnXWie7EReAbhnhA2eGz8sOIeWPuIQf9WFR9lrZvTKV4e1z3l94X-tQCOyt9EPJ3O_y6xZKZwKBVkbdRuhO55Y0pnEqMyb_ESC4dPhMjKQ_u2wp6b0_m0O1RlTrBGnwPY24SxqreikH8Xpqdwt4CNvPv5DLV9m15rZRpvqO8xJ5K46_J9ja-fFkbiz_AYQC61jo7SKJ0U84iPcn9Cgdm1rp77XZM_CqiuemrG93ld7hhYBD5MY3VEUjMYTOefFboT9IsoyA3jdSoM7u4wua4VuaduMW4t1IFbKDEzLlgtOmeHLbr4P6E93ec7qjqGs4V-oZE0-TFZh-gvA6KW5J9lIf-vqA0ZTmFU0I-BK-n9uKZxI1xsWWM0YupUwkFVuoZ9eSlqWeFKhPcAzJDyYC4WwdH3_j93RYAisyoPl1tX6MuVO8vxW3XK5C6T7zLT2BfRu9T2YMwaTTuzbGbaR6oyydBmP7wn-FdYdkeQ0Xes3eyWeWkenc-ySET4JjL8hhJNvJnMgFAGtxC8CnAcvCEE3rbXMQbLpBBd6nR3jurUMvJBJc0lipYpg23bImxDMSzDZ6TYUSf7hiEbhIhF7Ehy9PgNAir4AtBX8so9Ue9aCFceHlCTLltCNVyrsqzNQTLhokwk0_XZxulkrXga0GrHjsx5rvDDjIy828TwnoIAM_b4ATkyMeSuuW713XDBV5bAQPvDLx7OmtR-9FrZ9KUVYguxEzcTOhJy_1AFLfkWwPMdDWEHORTbXuPC5Q5Tv4uuTy40WzqdSsZ0tIRMEP6Iipyo3dF9GWGMjuB-o7dmimHjHNoR4bYwG-cDSaMtXimGGqF1VyNmIJERIrtHtmomUr9Ia3dW4AAoMD3S17GAD4VsOe4aoiMOPTs8xvLtzRzaH06dccf2a9y68ff4X6-H6s0=&lang=sage&interacts=eJyLjgUAARUAuQ==){.sage-run}

Background: [XMSS: A Practical Forward Secure Signature Scheme based on Minimal Security Assumptions](https://eprint.iacr.org/2011/484) (Buchmann, Dahmen and Hülsing, 2011) and [RFC 8391](https://www.rfc-editor.org/rfc/rfc8391).

## 1.6. FORS: few-time signatures

Removing the state requires a scheme that can sign a few messages with the same key. FORS (Forest Of Random Subsets) uses $k$ Merkle trees of height $a$ whose leaves are hashes of secret values. The message digest is split into $k$ chunks of $a$ bits, chunk $i$ selects a leaf in tree $i$, and the signature reveals that leaf's secret with its authentication path. The public key is the hash of the $k$ roots.

![FORS diagram with k = 3 trees of height a = 2. To sign the digits 1, 3 and 0, the signer reveals preimage p1 from the first tree, p3 from the second and p0 from the third, each with the two Merkle proof nodes needed to rebuild that tree's root. The verifier recomputes the three roots R1, R2 and R3 and hashes them into the public key.](/images/conduition-fors.svg){.dark}

*FORS with $k = 3$ and $a = 2$, from [conduition.io](https://conduition.io/cryptography/quantum-hbs/).*

Each signature reveals one of $2^a$ secrets per tree. To forge, an attacker needs a digest whose chunks only select secrets that were already revealed, and the probability of that grows slowly with the number of signatures.

```python
k, a = 3, 2

def fors_keygen():
    sks = [[os.urandom(16) for _ in range(2**a)] for _ in range(k)]
    trees = [merkle_levels([H(s) for s in sk]) for sk in sks]
    return (sks, trees), H(b"".join(t[-1][0] for t in trees))

def chunks(m):
    d = int.from_bytes(H(m), "big")
    return [(d >> (a * i)) % 2**a for i in range(k)]

def fors_sign(sk, m):
    sks, trees = sk
    return [(sks[i][c], auth_path(trees[i], c)) for i, c in enumerate(chunks(m))]

def fors_pk_from_sig(sig, m):
    roots = [root_from_path(H(s), c, path) for (s, path), c in zip(sig, chunks(m))]
    return H(b"".join(roots))

sk, pk = fors_keygen()
sig = fors_sign(sk, b"hello")
print(chunks(b"hello"))  # one leaf per tree
print(fors_pk_from_sig(sig, b"hello") == pk)  # True
```

[Click here to run on SageMath](https://sagecell.sagemath.org/?z=eNqdV9Fy6jYQfecr1HRuR04cAgTSTGaSx06e-tQ3D8MYLMC1sRnL5JJ-fc-uZFsy-Oa2eYmRd4_Ors6u1unhWFa12Md6n6frUJR6NErUVrzLc_AyEvirVH2qisZirPfxbPGEt-Mk3SldyyB6mT4tjdc6rbU8WMdEvALmELgokUyiVDw8iOeleHsT8ndxL1LxTTwHgfhNTMW2rPA7LUQVFzslp7PnwELnMTNdZepzpwpp99AZNolkqccneCTlQU6fAorC_R0w7KoPS_5H4_8u9QRu-De11noSCj0lF50t3Qh0FsLL56TTXSHpxcHPWaSzKF1G66WJKxRrAlTF6aCquFbSpqsf4oeq0u2nPBIgWKQ7HzXOcyIciNdXMPE3kBqbBP4u_6RHCZCwOR38jUYmDATfz-sIps5yG9r6Zq_yvLwJRscqLWp5hWxjYjgHQvwq_qpO6kcO60_lmv8R57q1Bxt6IW4FzpDezibzZ7H-rJXV6GYfp4U8h6KwCeodc7NMf2cW49kT49nAQMeDsk006ePMyHx4CT-e6VGuScJzOlVId2EVtYGDPkF3C0j73Fkn2tsbwHci2hDCM46NH-ZcA4sQGPTfquJ7WevmdIrXx4WnfF_olwlwVP4u1zc3479LpMwkDlIBa6N2I_QgGFI6kxiUeYuXWDg8ESIrD_ZthgM3pmO22lblgWCNPnuw1wkjq9d2If9uG0_hbgIbefvx9LV9nV5rZQqvr-8hJ5K46_JjjS-eJkbiL-JxJg5K63injNJJMY94VJsMArNrXT43qyZ-CKiuPDXj97guVwwsZ6G4Wac7kLoTve78s0J3Nr0QBblhv06Fs9tbBNeVItfUNcatRbrlEkpMj5vNJ52zwxYu4U9oT_t8B1XHcDbRr9SSRl-TdYj-0iNqSf5ZFur_itqQ4RAGBf04cyW9GdY0XkSTJWuMWky9V2KbVroWm_JU1KrCSow5ABFSHMzFIjj63vznqphBZFbl0XTpCn06d3s57qosV6tcfahcoy7iD6XtwZg16nZm2fS07_s0Vwxt3kf3BP8mpt0R5HSPtS-7ZV4ax8ejKhIZvcscdyjRxGRyJwilN4VgFOB9MCHMgqVXMQbLhBCf6v3qGNd7yygUadIMUbRMESzbEmEb2sMyfAHFjjrZNwzZIAIWsSPJ0eM3MaOETwR8Fa_cE_WuhLDy8ABNumwJ1XCtyrI2B8mEizJRTDdkG6eSdcrdgFY7dmTOfYUf7sgouE4McwoA7tjjC3JkYsidD7rVd8MFP1kCPe33bzz0mr299FrZ-NKKUELsxMUER0L2D1XSUmgBgtDRECrIodjWGifu4DANu9115kKzpVOpZExHS8gEEQ6oyNm1O7qLFsboAA8bvTVdDIWzbVuEW8JsfOhJGrYYKfoaoXVXI6YhkRGQ3SObNx3JT9LC7RVoAAXCI33tCvE9BVvedyHiHZqebR5D8Xo9h973u86wY3sbt27mPh6BYQzOj6hxk2yIRF98bbAGv5i6oME4WPZXMyvLulKKUXqy5InemcVsG9KZ-am9jxAkFOfGUPzZ0t4ptVUp-9bkaoyCZmI-FZk_6iJdY06SGQ5o8m3mg96HG3-wxejgKYZ1lDnC7HfKrLlrOXkXo0HH-qIwIgqJvmU2S7cG2BjLuHPth1lK47H3fdMG5W0-PF3i4PkAevqmAwC2VTfvJW0lBXbPdtJ0t7x-ufMu3q3t6clWiJ-m_pVtd2mXWa6YJ0ypHOnORnqs8fWgh27nfwFZc9Qb&lang=sage&interacts=eJyLjgUAARUAuQ==){.sage-run}

Background: [The SPHINCS+ Signature Framework](https://eprint.iacr.org/2019/1086) (Bernstein, Hülsing, Kölbl, Niederhagen, Rijneveld and Schwabe, 2019), where FORS was introduced.

## 1.7. Hypertrees and SLH-DSA

A hypertree is a tree of XMSS trees. The XMSS tree at the top uses its WOTS keys to sign the roots of the trees in the layer below, those sign the next layer, and the WOTS keys in the bottom layer sign FORS public keys. To sign a message:

1. Hash the message with some randomness. The hash selects one of the FORS keys at the bottom and gives the digest FORS will sign.
2. Sign the digest with that FORS key.
3. Add the XMSS signatures from that FORS key up to the root.

![SPHINCS hypertree diagram with three layers: a root tree, an intermediate tree and a bottom-level tree, each a Merkle tree of WOTS+ public keys. A WOTS+ key in each tree signs the root of the tree below it, and at the bottom a FORS public key signs the actual message. Highlighted nodes and lines are the parts revealed in a signature, with the root tree's root as the SPHINCS public key.](/images/conduition-sphincs.svg){.dark}

*SPHINCS hypertree, from [conduition.io](https://conduition.io/cryptography/quantum-hbs/).*

There is no state. The same message always takes the same path, and different messages land on pseudorandom FORS keys, which tolerate a few uses. This is SPHINCS+, standardized by NIST as SLH-DSA in FIPS 205.

```python
d, h = 2, 2

def ht_keygen():
    forest = [fors_keygen() for _ in range(2**(h * d))]
    layers = [[xmss_keygen(h) for _ in range(2**(h * (d - 1 - l)))] for l in range(d)]
    return (forest, layers), layers[-1][0][1]

def ht_sign(sk, m):
    forest, layers = sk
    R = os.urandom(16)
    digest = H(R + m)
    idx = int.from_bytes(digest, "big") % 2**(h * d)
    fors_sk, msg = forest[idx]
    sig = [R, fors_sign(fors_sk, digest)]
    for layer in layers:
        tree, leaf = idx // 2**h, idx % 2**h
        xmss_sk, root = layer[tree]
        sig.append(xmss_sign(xmss_sk, leaf, msg))
        msg, idx = root, tree
    return sig

def ht_verify(pk, m, sig):
    R, fors_sig, *xmss_sigs = sig
    digest = H(R + m)
    idx = int.from_bytes(digest, "big") % 2**(h * d)
    msg = fors_pk_from_sig(fors_sig, digest)
    for xmss_sig in xmss_sigs:
        if msg is None or xmss_sig[0] != idx % 2**h:
            return False
        msg = xmss_root_from_sig(xmss_sig, msg)
        idx //= 2**h
    return msg == pk

sk, pk = ht_keygen()
sig = ht_sign(sk, b"hello")
print(ht_verify(pk, b"hello", sig))  # True
print(ht_verify(pk, b"bye", sig))  # False
```

[Click here to run on SageMath](https://sagecell.sagemath.org/?z=eNqtWN9v4jgQfuev8Pa0p6TNUqClV1ViH099uofVvkUIBWJIjpCgOOzS--vvm7Gd2IF0d0-HVDU4M-PPM9_8MPnhWNWNyBKVFfk6EpUajVK5Fa_BOXwZCXxq2Zzq0kqMVZbM5k94O07znVRNEMYv06el1lrnjQoORjEVC5g5hK6VOEjjXNzfi-el-PxZBH-ITyIXH8VzGIrfxVRsqxrf81LUSbmTwXT2HBrTRcJIV3v5tpNlYPZQe2wSB5Uan6CRVodg-hTSKdzvIZtd9c2S_lHrvwZqAjX8mxppNYmEmpKK2i_dE6h9BC0fk8p3ZUAvDr7PYrWP82W8XupzRWJNBmV5Osg6aWRg3NU_4jdZ59u34EgGgSLf-VaToiDAoVgsgMTfIFDYJPR3-Sc_BjAS2ejgMxrpY-Dwfb-OIOost0db32SyKKqbcHSs87IJroC1IhpzKMRv4mt9ku8prN-kK_5nUqhWHmjohbgViCG9nU0en8X6rZGGo5ssycvgHInSOKgXZrtMnzOT8eyR8azNgMeDtE0V8ePMljl4KT-e6TFYE4UfKaqg7twwagMFdQLv5qD2uZNOlbc3DN-JeEMWnhE2fnjkHJhHsEH_DSu-V42y0SkXD3OP-T7RLx3gsPw1WN_cjP-u4DLtOFAFqDXbNdHDcIjpDGKQ5q291JjDE1lk5kG-9XDonum4X23r6kBmNT97Zq8Dhlev7UL63TYew10HWnr75-lz-zq8VkonXp_fQ0pEcVflfY7Pnyaa4i_iYSYOUqlkJzXTiTEPeJSbPQhm1jp_blb2_CBQU3tsxvdxU63YcDCLxM063wHUnehV558lurPpBSlIDft1LJzd3uJwXSpyTl1D3ErkW06hVNe42eOkU3bQQiX6Ce4pH-8g69iccfSCStLox2AdoB96QA3Iv6pS_ldSazB8hEFCP8xcSm-GOY0X8WTJHKMS02RSbPNaNWJTncpG1lhJMAfghHQOxmIsOPze_HJWzEAyw_J4unSJPn10azl61b6Qq0J-k4VCXiTfpDKB0WtU7fSyrmnfs7yQbFq_jz-R-c9i2oWgoD7WvuyWeWmcHI-yTIP4NSjQQwkmJpM7QVZ6UwhGAd4HE8IsXHoZo23pIySnJlsdkyYziCKRp3aIomU6wbJNEZahPQzCF0DsoJO8RcgCMWwROqIcPX4UM3L4REBX8songt6lEFbu78FJFy1Z1Vjrqmp0IBlwWaWS4UYs42Syyrka0GqHjsS5rvDDHQmF14FhToGBO9b4ATgS0eDOB9Xy22LBV6ZAj_v9jodak5mm19LGp1aMFGIlTiYokmU_qAEtRcZAGDkcQgY5ENtcY8cdHKRRt7vau6ZZ0slUEqbQkmUyEQ2wyNm1C91FCWPrMB5ZvtkqhsTZtiXCTWEWPvQoDVmMFH2O0LrLEV2QSAiW3ZA92orkO2nu1goUgBLHI37tSvE9B1redy6SHYqeKR5D5_VqDr3vV51hxbYbt2q6H4-AMAHmB-S4djZIoi5uG8zBH0xd4GASLvure0PLppaSrfRoyRO9M4uZMqT2-qvyLiFwKOLGpvja0vaUxrCUdRtS1UKhnZhP5d4fdeGuMTtJDwc0-dr5oHdx4wtbggqeY1hHmuOY_Uq5t72WnXcxGnSoLxIjpiPRXWazdHOAhbGMnmsuZjmNx979pj2Ut_nwdInAcwB6_KYAwLZhN-8VmEwKzZ7tpOlueb258y5e1_b4ZDLEd1O_ZZtd2mWmK-YJnSpH6tlwjxG-fujB7jxKI0EVYtbyPevfrWER93vylAf9Ct2DDKxIrTOK5E3WOlH8Sj6kCWqheeGvwJyjqVt0Uqnv40DDisw2oX0wxMeQ0R7n2mjqqHYc_IJHP6d1evAPHNzovnSzMjWvi7TRou1gzdlhvGJ3RqAJijJxhzgXfp0YzIb4S-QwolXRtkNndCD4PDrwObq-THSIbLHXTZaAZJHtzHjubsRcnbsSzsZiMtGNSgBip5CumLeKuiPgRGHX2vEtMi4iuzrdvVslWpIN0NAPHY4fInFrd_bG8v8vNG1E_PTpABj_t-63eCgCLbYX9_JCJnPFs79wFKguf1g4sbh6rdH9yPGn7aR-P7NGdQAuRysbamOV7Sz4Pt9WpOziV5_snR98sl_4rSf7iZ95_gUQHCuw&lang=sage&interacts=eJyLjgUAARUAuQ==){.sage-run}

Background: [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final).

# 2. SHRINCS

## 2.1. The idea

SHRINCS stands for "Shrunken SPHINCS". Most Bitcoin keys sign only a few times, usually from one device, so SHRINCS has two signing paths derived from the same seed: a stateful one (a Merkle tree of WOTS+C keys) with small signatures, used while the state is known to be good, and a stateless one (SLH-DSA) used otherwise, for example after restoring from a seed backup. The public key contains the roots of both.

Everything is built on SHA256 truncated to $n = 16$ bytes, targeting NIST security category 1, which the spec describes as "128 bits of classical and 64 bits of quantum security".

> **History**. The December 2025 announcement mentions 324-byte signatures. In the current spec the smallest signature is 548 bytes, since WOTS+C uses $w = 16$ with 32 chains. The numbers here are from the current spec.

Background: [SHRINCS announcement](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158) on Delving Bitcoin.

## 2.2. Keys

- Seed: 48 random bytes, split into $\text{sk\_seed}$, $\text{sk\_prf}$ and $\text{pk\_seed}$ (16 bytes each).
- Public key: 48 bytes,

  $$
  \text{PK} = \text{pk\_seed} \,\|\, \text{sl\_root} \,\|\, \text{sf\_root}
  $$

  where $\text{sl\_root}$ is the root of the stateless hypertree and $\text{sf\_root}$ is the root of the stateful tree.
- Secret key: 82 bytes, with the three seed parts, both roots, and a 2-byte $\text{sf\_structure}$ describing the shape of the stateful tree.

The signer chooses the shape of the stateful tree at key generation. The verifier doesn't need to know it.

> **Tweakable hashes**. SHRINCS never calls plain SHA256. Every hash is prefixed with a public seed $\text{pk\_seed}$ and a 22-byte address $\text{ADRS}$ saying where in the structure the call happens (tree, layer, chain, step), so a hash computed in one place is useless anywhere else. The spec has several of these, like $F$ for chain steps and $H$ for Merkle nodes, all of the form:
>
> $$
> F(\text{pk\_seed}, \text{ADRS}, M) = \text{SHA256}(\text{pk\_seed} \,\|\, 0^{48} \,\|\, \text{ADRS} \,\|\, M)[{:}16]
> $$
>
> The 48 zero bytes pad $\text{pk\_seed}$ to a 64-byte SHA256 block, so its midstate is computed once per key.

## 2.3. The stateful path: FXMSS

The stateful tree is an XMSS variant with WOTS+C leaves, which the spec calls FXMSS ("flexible XMSS"). It has two shapes.

UXMSS is unbalanced. In a tree of depth $D$, the first leaf is right below the root, the second one level lower, and so on:

```
              root
             /    \
           s1      L0      <- signature 0: depth 1, path of 1 node
          /  \
        s2    L1           <- signature 1: depth 2, path of 2 nodes
       /  \
     L3    L2              <- signatures 2 and 3: depth 3, path of 3 nodes
```

A tree of depth $D$ has $D + 1$ leaves. The first signature has an authentication path of one node, and each following signature adds 16 bytes. A key that signs once or twice only ever produces the smallest signatures.

BXMSS is a regular balanced tree of depth $D$, with $2^D$ signatures of equal size. The spec gives depths from 8 to 20 as typical, for keys that sign more often.

The layout of a stateful signature:

| Field | Size |
|---|---|
| Indicator: the leaf's height in the tree (any value below 255) | 1 byte |
| Randomizer $R$ | 16 bytes |
| Leaf index | $\lceil \min(d, 64) / 8 \rceil$ bytes |
| WOTS+C counter | 2 bytes |
| WOTS+C chain values (32 × 16) | 512 bytes |
| Authentication path ($d$ × 16) | $16d$ bytes |

where $d$ is the depth of the leaf. For a UXMSS key, signature number $q$ (counting from 0) has $d = q + 1$:

| Signature $q$ | Depth $d$ | Size |
|---|---|---|
| 0 | 1 | 548 bytes |
| 1 | 2 | 564 bytes |
| 2 | 3 | 580 bytes |
| 7 | 8 | 660 bytes |
| 15 | 16 | 789 bytes |
| 31 | 32 | 1,047 bytes |
| 63 | 64 | 1,563 bytes |
| 254 | 255 | 4,619 bytes (the maximum) |

For BXMSS of depth 8 every signature is 660 bytes, and for depth 20 every signature is 854 bytes.

## 2.4. The stateless path

The stateless path is SLH-DSA (1.7) with its own parameters:

- FORS with $k = 10$ trees of height $a = 13$, which is 130 bits of digest (stored in 17 bytes). Each tree costs a secret plus 13 path nodes, 14 × 16 bytes, so 10 × 224 = 2,240 bytes.
- A hypertree of $d = 5$ layers of XMSS trees of height $h' = 9$, total height 45. Each layer is a WOTS signature with checksum, which the spec calls WOTS-TW (32 message chains and 3 checksum chains, 35 × 16 = 560 bytes), plus 9 path nodes (144 bytes), so 5 × 704 = 3,520 bytes.

The full signature:

| Field | Size |
|---|---|
| Indicator `0xFF` | 1 byte |
| Randomizer $R$ | 16 bytes |
| FORS signature ($k = 10$, $a = 13$) | 2,240 bytes |
| Hypertree signature ($d = 5$, $h' = 9$) | 3,520 bytes |
| Total | 5,777 bytes |

SLH-DSA-SHA2-128s signatures are 7,856 bytes. Its parameters allow up to $2^{64}$ signatures per key, many more than a Bitcoin key needs, and allowing fewer signatures gives smaller ones: according to the spec, SHRINCS's is 26% smaller. It is still more than ten times a first stateful signature.

Each path signs the root of the other one together with the message: a stateful signature signs $\text{sl\_root} \,\|\, \text{message}$, and a stateless one signs $\text{sf\_root} \,\|\, \text{message}$.

## 2.5. Choosing a path and verifying

The signer reads its state counter and looks up the next leaf for the tree shape. If there is one and the state is trustworthy, it increments and persists the counter, then signs on the stateful path. Otherwise it signs on the stateless path.

The verifier checks the first byte. `0xFF` means stateless, and the SLH-DSA signature is verified against $\text{sl\_root}$. Any other value is the height of a stateful leaf, which gives the depth $d$ and the exact signature length (between 548 and 4,619 bytes). The verifier recomputes the WOTS+C public key, hashes up the path and compares with $\text{sf\_root}$.

Costs from the spec, in SHA256 compressions:

| Operation | SHA256 compressions |
|---|---|
| Stateful verification | 255 to 509 |
| Stateless verification | 467 to 2,792 |
| BIP-340 Schnorr verification, for comparison | about 127 equivalent |
| Stateless signing (average) | 1,707,229 |
| UXMSS depth 255 key generation | 425,982 |
| UXMSS depth 255 signing (average) | 133,326 |
| BXMSS depth 20 key generation | 547,649,022 |

Stateful verification costs 2 to 4 Schnorr verifications, and stateless verification up to about 22. Stateless signing, at about 1.7 million compressions, is fine on a laptop but slow on a hardware wallet.

## 2.6. Managing state

A stateful leaf must never sign two different messages. The spec's rules for the state:

- The state is a single counter, and it must never decrement.
- The counter is incremented and persisted before a stateful signature is returned.
- The state is not backed up, restored, exported or imported, and there is no concurrent signing.
- If the state is lost or uncertain, the implementation must refuse the stateful path and only sign statelessly.

The last rule is what the announcement calls static backups. The seed is enough to recover the funds, and a restored wallet signs on the stateless path. Only the original device, with its counter, produces small signatures.

> **Note on multiple devices**. Two devices with the same seed can't both use the stateful path, since they would use the same leaves for different messages.

> **Note on FIPS 205**. The spec says the stateless signing and verification match FIPS 205, except that the caller provides the randomness. The parameter set is not a standard one, though, and WOTS+C is not part of SLH-DSA, so a FIPS 205 HSM can only produce SHRINCS signatures if it accepts custom parameters.

# 3. SHRINCS in the Bitcoin proposal

In the design, a new P2MR output commits to a Merkle tree of Tapscript-like leaves. A leaf can require a SHRINCS signature alone, or a SHRINCS and a P-521 signature together. The hybrid protects against bugs in the stateful wallet code, since a state mistake alone isn't enough to steal the coins.

Leaves with only P-521 may be disabled by a later soft fork if they come under threat, so wallets are expected to always include at least one SHRINCS leaf. One suggestion in the thread for multiple signing devices is to give each one its own SHRINCS key in a separate leaf.

A SHRINCS public key is 48 bytes and segwit witness programs are at most 40 bytes, which rules out a Taproot-style key path. P2MR is basically Taproot without the key path.

There is no opcode name yet. The SHRINCS announcement thread discussed a single `OP_SHRINCS` against separate opcodes for the stateful and stateless parts.

The question I'm left with: why not keep secp256k1? The authors' answer is that confidence in it is eroding, so a secp256k1 leaf would likely have to be disabled soon after activation, which gets too close to confiscating coins. Most of the thread pushed back and asked for at least a SHRINCS and secp256k1 hybrid leaf: it is no weaker than SHRINCS alone, and libsecp256k1 is already in consensus. I think that's fine, and we don't have stronger evidence than [this](https://x.com/eastdakota/status/2130185082015305914):

![Tweet by Matthew Prince (@eastdakota): "And it won't even require a quantum computer it turns out...", quoting Sami Ferahi (@rum_economy): "BTC holders don't seem to realize how serious the quantum computing threat is."](/images/eastdakota-quantum-tweet.png)
