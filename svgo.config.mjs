/*!
 * A11y-SVG-Studio — SVGO configuration
 * Copyright (C) 2026 A11y-SVG-Studio contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 */

export default {
  multipass: true,
  js2svg: { pretty: true, indent: 2 },
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          cleanupIds: false,
          collapseGroups: false,
          mergePaths: false,
          removeDesc: false,
          removeUnknownsAndDefaults: { keepRoleAttr: true },
          // These ignore CSS in the file, so they break dark mode, rounded
          // corners and transforms in some of our samples
          convertShapeToPath: false,
          convertTransform: false,
          inlineStyles: false,
          moveGroupAttrsToElems: false
        }
      }
    },
    'removeMetadata',
    'removeEditorsNSData',
    {
      name: 'cleanupNumericValues',
      params: { floatPrecision: 3 }
    },
    {
      name: 'convertPathData',
      params: { floatPrecision: 3 }
    }
  ]
};
