import { start } from '../core/runtime';
import { NAMES } from '../generated/names';

start({ names: NAMES, version: __PLUGIN_VERSION__ });

declare const __PLUGIN_VERSION__: string;
