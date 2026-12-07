/**
 * Lokale Avataaars-Erzeugung. Kein Aufruf der DiceBear-HTTP-API.
 * Avataaars von Pablo Stanley, frei für private und kommerzielle Nutzung:
 * https://avataaars.com/
 * DiceBear-Code: MIT. Stildefinition: @dicebear/styles 11.2.0
 */
import { Avatar, Style } from '@dicebear/core';
import definition from '@dicebear/styles/avataaars.json' with { type: 'json' };

const style = new Style(definition);

globalThis.NLDicebear = {
  render(options) {
    return new Avatar(style, options).toString();
  }
};
