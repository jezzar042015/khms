const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LENGTH = 8;
// Largest multiple of the alphabet size that fits in a byte; bytes at or above it
// are discarded so every character is equally likely.
const LIMIT = 256 - (256 % ALPHABET.length);

export default {
    generate(): string {
        let id = '';
        while (id.length < LENGTH) {
            for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH * 2))) {
                if (byte < LIMIT) id += ALPHABET[byte % ALPHABET.length];
                if (id.length === LENGTH) break;
            }
        }
        return id;
    }
}
