const { randInt } = require('./../../../helpers');

const gameState = {
    characters: [],
    retired: [],
}

const getCharacterByUserID = function(id, errorOnFail = true) {
    const character = gameState.characters.find(char => char.userID === id);
    if (!character && errorOnFail) {
        throw Error(`You do not have a character yet! Join the game first with the !join command.`);
    }
    return character;
}

const constrainInt = function(num, min, max) {
    return Math.min(Math.max(parseInt(num), min), max);
}

const getDegreeOfSuccess = function(diceResult, stress, mode) {
    const successTable = [
        'Disaster..',
        'Partial Success.',
        'Complete Success!',
    ]

    let degree = 0;

    if (diceResult >= 10) {
        degree = 2
    } else if (diceResult < 10 && diceResult >= stress) {
        degree = 1
    } else if (diceResult < 10 && diceResult < stress) {
        degree = 0
    }

    return successTable[constrainInt(degree + mode, 0, 2)];
}

const skillTest = function(character, numDice, mod = 0, mode = 0) {
    if (numDice < 1) {
        throw Error("Must roll 1 or more dice.")
    }

    //Create array of size numDice
    const dice = new Array(numDice).fill(0);
    //Roll all dice
    const diceResults = dice.map(d => {
        return randInt(10) + 1;
    });
    //Get highest dice
    const highest = diceResults.reduce((prev, cur) => {
        return cur > prev ? cur : prev;
    }, 0);
    //Get final result (highest dice + modifier)
    const diceResult = highest + mod;
    const initialStress = character.stress;
    let stressed = false;
    let critical = false;
    let successDegree = getDegreeOfSuccess(diceResult, character.stress, mode);

    if (diceResults.indexOf(1) > -1) {
        //Check for stress
        stressed = true;
        character.changeStress(numDice);
    } else if (diceResults.indexOf(10) > -1) {
        //Check for critical success
        critical = true;
        successDegree = 'Critical Success!';
    }

    const resultString = 
        `~\nCurrent Stress: ${initialStress}`
        + `${ mode < 0 ? `\nDisadvantaged` : mode > 0 ? `\nAdvantaged` : ``}`
        + `\nRolled ${diceResults.join(', ')}. ${mod ? `\n${highest} + ${mod} = ${diceResult}!` : ''}`
        + `\n**${successDegree}**`
        + `${stressed ? `\nRolled a 1! (Stress + ${numDice})` : ``}`;
    return resultString;
}

module.exports = {
    join: {
        description: `Create a new character in the current session.`,
        help: `
            Creates a new character in the current gaming session.
            Use !retire command to remove character and leave game.
        `,
        run(message) {
            const character = getCharacterByUserID(message.author.id, false);

            //Check for existing character
            if (character) {
                throw Error(`Character '${character.name}' already exists for <@${message.author.id}>. Use !retire command first to remove existing character.`);
            }

            gameState.characters.push({
                userID: message.author.id,
                name: 'Unnamed Character',
                description: '',
                stress: 3,
                doom: 10,
                boons: {
                    items: [],
                    specialties: [],
                },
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
                        throw Error(`Boon type ${type} does not exist in ${type}.`);
                    }
                    this.boons[type].push({
                        name,
                        rank
                    });
                    return this;
                },
                removeBoon(type, name) {
                    if (!this.boons[type]) {
                        throw Error(`Boon type ${type} does not exist.`);
                    }
                    const foundBoon =  this.boons[type].findIndex(boon => boon.name === name);

                    if(foundBoon < 0) {
                        throw Error(`'${name}' does not exist in ${type}.`);
                    }

                    this.boons[type].splice(foundBoon, 1);
                    return this;
                },
                modifyBoons(operation, type, boonString) {
                    const boonWithRankRegEx = /(.+)\((\d)\)/;
                    let name, rank, result;

                    if (boonString.match(boonWithRankRegEx)) {
                        const captureGroups = boonWithRankRegEx.exec(boonString);
                        name = captureGroups[1];
                        rank = captureGroups[2];
                    } else {
                        name = boonString;
                        rank = 1;
                    }

                    name = name.trim();

                    if (operation === 'add') {
                        this.addBoon(type, name, rank);
                        result = `Successfully added ${name} to ${type}.`;
                    } else if (operation === 'remove') {
                        this.removeBoon(type, name);
                        result = `Successfully removed ${name} from ${type}.`;
                    } else if (operation === 'list') {
                        result =
                            `${this.name}'s ${type}:\n`
                            + this.getBoonList(type);
                    } else {
                        throw Error(`${operation} is not a valid operation.`);
                    }

                    return result;
                },
                getBoonList(type) {
                    if (!['specialties', 'items'].includes(type)) {
                        throw Error(`${type} is not a valid boon type.`);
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
                }
            });

            message.channel.send(`Created new blank character for <@${message.author.id}>`);
        }
    },
    name: {
        description: `Set your character's name.`,
        help: `
            Set character's name.
            e.g. "!name Samantha"
        `,
        run(message, ...name) {
            const newName = name.join(' ');

            const character = getCharacterByUserID(message.author.id);
            character.setName(newName);
            message.channel.send(`Character name set to ${newName}.`);
        }
    },
    description: {
        description: `Set your character's description.`,
        help: `
            Set character's description.
            e.g. "!description Portly postal worker with a distinct limp,
            shoulder length hair in messy curls, and a tired look."
        `,
        run(message, ...description) {
            const newDescription = description.join(' ');

            const character = getCharacterByUserID(message.author.id);
            character.setDescription(newDescription);
            message.channel.send(`Character description has been set.`);
        }
    },
    spec: {
        description: `Add or remove specialties to your character.`,
        help: `
            Add or remove specialties to your character at any rank.
            e.g. "!spec add Acrobatics(2)"
            or "!spec remove Comedian"
            If no rank is specified specialty will be added at rank 1.
        `,
        run(message, operation, ...args) {
            const boonString = args.join(' ');
            const character = getCharacterByUserID(message.author.id);
            message.channel.send(character.modifyBoons(operation, 'specialties', boonString),
                { code: operation === 'list'}
            );
        }
    },
    item: {
        description: `Add or remove items from your character's inventory.`,
        help: `
            Add or remove an item.
            e.g. "!item add Fine Blade (3)" or "!item remove glasses"
            If no rank is specified specialty will be added at rank 1.
        `,
        run(message, operation, ...args) {
            const boonString = args.join(' ');
            const character = getCharacterByUserID(message.author.id);
            message.channel.send(character.modifyBoons(operation, 'items', boonString),
                { code: operation === 'list'}
            );
        }
    },
    test: {
        description: `Roll a skill test and suffer the consequences!`,
        help: `
            Roll 1 to 3 d10 + any modifiers to overcome an 
            obstacle, avoid danger, or attempt something dangerous.
            e.g. "!test 1+3" to roll 1d10 + 3.
            To roll with advantage or disadvantage, use !atest or !dtest instead.
        `,
        run(message, arg, mode = 0) {
            const rollOptionsRegEx = /(\d)(\+(\d))?/;
            if (!arg || !arg.match(rollOptionsRegEx)) {
                throw Error("Invalid format for skill test.");
            }

            const character = getCharacterByUserID(message.author.id);

            const RegExResults = rollOptionsRegEx.exec(arg);
            const numDice = parseInt(RegExResults[1]);
            const modifier = parseInt(RegExResults[3]) || 0;

            if (numDice > 3) {
                throw Error("You may not roll more than 3 dice in a skill test.");
            }

            message.channel.send(skillTest(character, numDice, modifier, mode));
        }
    },
    atest: {
        hide: true,
        run(message, arg) {
            const commands = this.getAvailableCommands(message.channel.name, message.member.roles);
            commands.test.run(message, arg, 1);
        }
    },
    dtest: {
        hide: true,
        run(message, arg) {
            const commands = this.getAvailableCommands(message.channel.name, message.member.roles);
            commands.test.run(message, arg, -1);
        }
    },
    death: {
        description: `Roll 1d100. If you roll less than your current doom value, your character dies.`,
        help: `
            Rolls 1d100. If you roll less than your 
            current doom value, your character dies.
            You cannot modify this roll.
        `,
        run(message) {
            const character = getCharacterByUserID(message.author.id);
            const result = randInt(100) + 1;
            const isDead = result <= character.doom;
            
            message.channel.send(`~\nRolling for death..\nChance of death: ${character.doom}%`);
            setTimeout(() => {
                message.channel.send(`${result}! ${isDead ? `${character.name} has died.` : `Not dead yet..`}`);
            }, 5000);

            if (isDead) {
                character.retire();
            }
        },
    },
    injure: {
        description: `Roll 1d10 for injury, plus applicable armor modifier.`,
        help: `
            Rolls 1d10, adding the result to your doom value.
            Can add an armor modifier equal to the quality value
            of relevant equipped armor.
            e.g. "!injure 3" for to roll an injury with armor value of 3.
        `,
        run(message, armorString) {
            const character = getCharacterByUserID(message.author.id);
            let armor = 0;
            
            if (armorString && armorString.match(/\d/)) {
                armor += parseInt(armorString);
            }

            const roll = randInt(10) + 1
            const result = Math.max(roll - armor, 0);
            character.changeDoom(result);

            message.channel.send(`~\nRolled for Injury..\n${roll}${armor > 0 ? ` - ${armor} Armor = ${result}` : `` }!\nDoom score is now ${character.doom}.`);
        }
    },
    retire: {
        description: `Remove your character from the game.`,
        help: `
            Removes your current character from play,
            allowing you to create a new character
            with the !join command. Cannot be undone.
        `,
        run(message) {
            const character = getCharacterByUserID(message.author.id);
            character.retire();
            message.channel.send(`${character.name} has been retired.`);
        }
    },
    stats: {
        description: `List full character sheet for a character.`,
        help: `
            List full character sheet for a character.
            e.g. "!stats @BlueGreenWizard" or just "!stats".
            Lists own character if no mention is included.
        `,
        run(message) {
            const mention = message.mentions.users.first()
            const id = mention ? mention.id : message.author.id;
            const c = getCharacterByUserID(id, false);
            if (!c) {
                throw Error(`No active character found for <@${id}>.`);
            }

            message.channel.send(
                `${c.name}`
                + `${c.description ? `\n${c.description}` : ``}`
                + `\n\nStress: ${c.stress}, Doom: ${c.doom}`
                + `\n\nSpecialties:\n${c.getBoonList('specialties')}`
                + `\n\nItems:\n${c.getBoonList('items')}`,
                { code: true }
            );
        }
    }
}