const { randInt, constrainInt } = require('./../../../helpers');
const { throwCommandError } = require('./../../../commandHelpers');
const fs = require('fs');

let gameState = {
    characters: [],
    retired: [],
}

//Auto save every minute
setInterval(() => {
    saveGameState();
}, 60000);

const characterPrototype = {
    setName(value) {
        this.name = value;
        return this;
    },
    setDescription(value) {
        this.description = value;
        return this;
    },
    addBoon(type, name, rank) {
        if (!this.boons[type]) {
            throwCommandError(`Boon type '${type}' does not exist.`);
        }
        this.boons[type].push({
            name,
            rank
        });
        return this;
    },
    removeBoon(type, name) {
        if (!this.boons[type]) {
            throwCommandError(`Boon type ${type} does not exist.`);
        }
        const foundBoon =  this.boons[type].findIndex(boon => boon.name === name);

        if(foundBoon < 0) {
            throwCommandError(`'${name}' does not exist in ${type}.`);
        }

        this.boons[type].splice(foundBoon, 1);
        return this;
    },
    modifyBoons(type, name, rank) {
        if (!['specialties', 'items'].includes(type)) {
            throwCommandError(`Boon type ${type} does not exist.`);
        }

        if (!name) {
            throwCommandError("Name must not be blank.");
        }
        if (rank && !rank.toString().match(/^[0-5]$/)) {
            throwCommandError("Rank must be a digit between 0 and 5");
        }

        const newName = name.trim().toLowerCase();
        const newRank = parseInt(rank);
    
        const existingBoon = this.boons[type].find(boon => {
            return boon.name.toLowerCase() === newName;
        });

        if (existingBoon) {
            if (!rank) {
                throwCommandError(`${newName} already exists. Must include rank to modify, or rank 0 to remove.`);
            }

            if (newRank === 0) {
                this.removeBoon(type, newName);
                return `Successfully removed ${name} from ${type}.`;
            } else {
                if (existingBoon.rank === newRank) {
                    throwCommandError(`${newName} already exists at rank: ${newRank}.`);
                } else {
                    const oldRank = existingBoon.rank;
                    existingBoon.rank = newRank;
                    return `Successfully updated ${newName} rank from ${oldRank} to ${newRank}.`;
                }
            }
        } else {
            this.addBoon(type, newName, newRank);
            return `Successfully added ${name} to ${type}.`;
        }
    },
    getBoonList(type) {
        if (!['specialties', 'items'].includes(type)) {
            throwCommandError(`${type} is not a valid boon type.`);
        }

        if (this.boons[type].length < 1) {
            return `None.`;
        }

        return this.boons[type].map(boon => {
            return `${boon.name}${boon.rank > 1 ? ` ${boon.rank}` : ``}`;
        }).join(`, `)
    },
    changeStress(num) {
        let newStress = this.stress + num;
        if (newStress > 9) {
            //If over 9 stress, add 5 doom for each stress over 9
            this.changeDoom((newStress - 9) * 5);
        }
        //Set new stress value (min 3, max 9)
        this.stress = constrainInt(newStress, 3, 9);
        return this;
    },
    changeDoom(num) {
        let newDoom = this.doom + num;
        this.doom = constrainInt(newDoom, 10, 100);
        return this;
    },
    retire() {
        gameState.retired.push(
            gameState.characters.splice(
                gameState.characters.indexOf(this), 1
            )
        );
    },
}

const saveGameState = function() {
    const json = JSON.stringify(gameState);
    fs.writeFile('strainData.json', json, 'utf8', (err) =>{
        if (err) {
            throw Error(err);
        }
    });
}

const loadGameState = function() {
    fs.readFile('strainData.json', 'utf8', (err, data) => {
        if (err) {
            throw Error(err);
        }
        gameState = JSON.parse(data);
        //Re-apply methods to parsed JSON characters (Yes this is super hacky)
        gameState.characters.forEach(character => {
            character = Object.assign(character, characterPrototype);
        });
    });
}

const getCharacterByUserID = function(id, errorOnFail = true) {
    const character = gameState.characters.find(char => char.userID === id);
    if (!character && errorOnFail) {
        throwCommandError(`You do not have a character yet! Join the game first with the !join command.`);
    }
    return character;
}

const createCharacter = function(userID) {
    let character = getCharacterByUserID(userID, false);

    //Check for existing character
    if (character) {
        throwCommandError(`Character '${character.name}' already exists for <@${userID}>. Use !retire command first to remove existing character.`);
    }

    characterProperties = {
        userID: userID,
        name: 'Unnamed Character',
        description: '',
        stress: 3,
        doom: 10,
        boons: {
            items: [],
            specialties: [],
        }
    };
    
    const characterObject = Object.assign(Object.create(characterPrototype), characterProperties);
    gameState.characters.push(characterObject);
    return characterObject;
}

module.exports = {
    saveGameState,
    loadGameState,
    getCharacterByUserID,
    createCharacter
}