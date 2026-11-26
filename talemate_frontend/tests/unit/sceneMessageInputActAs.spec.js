import { describe, expect, it } from 'vitest';
import SceneMessageInput from '@/components/SceneMessageInput.vue';

// Drives SceneMessageInput.cycleActAs against a fake vm that applies its own
// update:actAs emits, the way the parent's v-model:act-as does.
function inputWith(activeCharacters, playerCharacterName, actAs = null) {
    const vm = {
        actAs,
        activeCharacters,
        playerCharacterName,
        $emit(event, value) {
            if (event === 'update:actAs') this.actAs = value;
        },
    };
    vm.cycleActAs = SceneMessageInput.methods.cycleActAs.bind(vm);
    return vm;
}

function tabPresses(vm, count) {
    const seen = [];
    for (let i = 0; i < count; i++) {
        vm.cycleActAs();
        seen.push(vm.actAs);
    }
    return seen;
}

describe('Tab cycling who the player speaks as', () => {
    it.each([
        ['the player is last', ['Alice', 'Bob', 'Player']],
        ['the player is first', ['Player', 'Alice', 'Bob']],
        ['a character was activated after the player', ['Alice', 'Player', 'Bob']],
        ['several characters sit behind the player', ['Alice', 'Player', 'Bob', 'Cara']],
    ])('reaches every active character when %s', (_, activeCharacters) => {
        const npcs = activeCharacters.filter((name) => name !== 'Player');
        const vm = inputWith(activeCharacters, 'Player');

        expect(tabPresses(vm, npcs.length + 2)).toEqual([...npcs, '$narrator', null]);
    });

    it('wraps around to the first character after returning to the player', () => {
        const vm = inputWith(['Alice', 'Player', 'Bob'], 'Player');

        expect(tabPresses(vm, 8)).toEqual(['Alice', 'Bob', '$narrator', null, 'Alice', 'Bob', '$narrator', null]);
    });

    it('cycles every character when the scene has no player character', () => {
        const vm = inputWith(['Alice', 'Bob'], null);

        expect(tabPresses(vm, 4)).toEqual(['Alice', 'Bob', '$narrator', null]);
    });

    it('toggles between the player and the narrator when the player is alone', () => {
        const vm = inputWith(['Player'], 'Player');

        expect(tabPresses(vm, 4)).toEqual(['$narrator', null, '$narrator', null]);
    });

    it('stays on the narrator when no characters are active', () => {
        const vm = inputWith([], null);

        expect(tabPresses(vm, 2)).toEqual(['$narrator', '$narrator']);
    });

    it('moves on to the first character when the one spoken as has left the scene', () => {
        const vm = inputWith(['Alice', 'Player', 'Bob'], 'Player', 'Departed');

        vm.cycleActAs();

        expect(vm.actAs).toBe('Alice');
    });
});
