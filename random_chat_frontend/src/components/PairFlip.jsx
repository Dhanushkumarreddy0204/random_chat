import { useEffect, useState } from 'react';

const symbols = [
    { glyph: '✦', name: 'Star', color: 'rose' },
    { glyph: '●', name: 'Circle', color: 'mint' },
    { glyph: '◆', name: 'Diamond', color: 'gold' },
    { glyph: '▲', name: 'Triangle', color: 'blue' }
];

function shuffledDeck() {
    const deck = [...symbols, ...symbols];
    for (let index = deck.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [deck[index], deck[other]] = [deck[other], deck[index]];
    }
    return deck;
}

export default function PairFlip() {
    const [deck, setDeck] = useState([]);
    const [open, setOpen] = useState([]);
    const [matched, setMatched] = useState([]);
    const [moves, setMoves] = useState(0);

    useEffect(() => {
        if (open.length !== 2) return;
        const [first, second] = open;
        const same = deck[first] === deck[second];
        const timer = window.setTimeout(() => {
            if (same) setMatched(previous => [...previous, first, second]);
            setOpen([]);
        }, same ? 200 : 650);
        return () => window.clearTimeout(timer);
    }, [open, deck]);

    function reset() {
        setDeck(shuffledDeck());
        setOpen([]);
        setMatched([]);
        setMoves(0);
    }

    function flip(index) {
        if (open.length === 2 || open.includes(index) || matched.includes(index)) return;
        if (open.length === 1) setMoves(previous => previous + 1);
        setOpen(previous => [...previous, index]);
    }

    return (
        <section className="rc-card rc-game" aria-labelledby="game-title">
            <div className="rc-game-heading">
                <div><h2 id="game-title">Pair Flip</h2><p>Flip two cards and find all four matching pairs.</p></div>
                {deck.length > 0 && <button className="rc-text" onClick={reset}>Restart</button>}
            </div>
            {deck.length === 0 ? (
                <div className="rc-game-intro">
                    <div className="rc-game-preview" aria-hidden="true"><span>✦</span><span>◆</span></div>
                    <button className="rc-button" onClick={reset}>Play game</button>
                </div>
            ) : (
                <>
                    <div className="rc-game-grid">
                        {deck.map((card, index) => {
                            const found = matched.includes(index);
                            const revealed = found || open.includes(index);
                            return (
                                <button type="button" key={index} className="rc-tile" data-revealed={revealed}
                                    data-color={revealed ? card.color : undefined} aria-pressed={revealed}
                                    aria-disabled={found || open.length === 2 || open.includes(index)}
                                    aria-label={revealed ? `Card ${index + 1}: ${card.name}${found ? ', matched' : ''}` : `Flip card ${index + 1}`}
                                    onClick={() => flip(index)}>
                                    <span aria-hidden="true">{revealed ? card.glyph : '◇'}</span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="rc-game-score" role="status">
                        {matched.length === deck.length ? `All four pairs found in ${moves} moves!` : `${matched.length / 2} of 4 pairs · ${moves} moves`}
                    </p>
                </>
            )}
        </section>
    );
}
