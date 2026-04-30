import fs from 'fs';
import path from 'path';

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace requires: const/let/var X = require('Y')
    content = content.replace(/(?:const|let|var)\s+([^=]+)\s*=\s*require\(['"]([^'"]+)['"]\);?/g, (match, p1, p2) => {
        let importPath = p2;
        // add .js to local imports
        if (importPath.startsWith('.') && !importPath.endsWith('.js') && !importPath.endsWith('.json')) {
            importPath += '.js';
        }
        return `import ${p1} from '${importPath}';`;
    });

    // Replace module.exports = { ... } or module.exports = function
    // For simplicity, just replace module.exports =
    content = content.replace(/module\.exports\s*=\s*/g, 'export default ');

    fs.writeFileSync(filePath, content, 'utf8');
}

import { globSync } from 'glob'; // not installed? We can just pass the files to script.
