// Before the unit tests: each open project's theme CSS, made from its input by the installed kit, as the build makes it.
import { writeThemes } from '../scripts/project-themes.mjs';

export default function setup() {
  writeThemes();
}
