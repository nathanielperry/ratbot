const { getCharacterByUserID, saveGameState, loadGameState } = require('./strain');
const { throwCommandError } = require('./../../../commandHelpers');

const getArgsWithMentionRemoved = function(args) {
    return args.filter(arg => !arg.match(/\<\@.+\>/));
}

const getMentionedUser = function(message) {
    const user = message.mentions.users.first();
    if (!user) {
        throwCommandError("User not specified.");
    }
    return user;
}

module.exports = {
    'set-name': {
        hide: true,
        run(message, ...args) {
            const name = getArgsWithMentionRemoved(args).join(' ');
            const user = getMentionedUser(message);
            const character = getCharacterByUserID(user.id);

            character.setName(name);
            message.channel.send(`<@${user.id}>'s character name set to ${name}.`);
        }
    },
    'set-desc': {
        hide: true,
        run(message, ...args) {
            const description = getArgsWithMentionRemoved(args).join(' ');
            const user = getMentionedUser(message);
            const character = getCharacterByUserID(user.id);

            character.setDescription(description);
            message.channel.send(`<@${user.id}>'s character description set to ${description}.`);
        }
    },
    'set-stress': {
        hide: true,
        run(message, ...args) {
            const newStress = parseInt(getArgsWithMentionRemoved(args)[0]);
            const user = getMentionedUser(message);
            const character = getCharacterByUserID(user.id);

            character.stress = newStress;
            
            message.channel.send(`<@${user.id}>'s character stress set to ${newStress}.`);
        }
    },
    'set-doom': {
        hide: true,
        run(message, ...args) {
            const newDoom = parseInt(getArgsWithMentionRemoved(args)[0]);
            const user = getMentionedUser(message);
            const character = getCharacterByUserID(user.id);

            character.doom = newDoom;
            message.channel.send(`<@${user.id}>'s character doom set to ${newDoom}.`);
        }
    },
    'set-spec': {
        hide: true,
        run(message, ...args) {
            const argsArray = getArgsWithMentionRemoved(args);
            const operation = argsArray[0]; 
            const boonString = argsArray.slice(1).join(' ');
            const user = getMentionedUser(message);
            const character = getCharacterByUserID(user.id);
            message.channel.send(character.modifyBoons(operation, 'specialties', boonString),
                { code: operation === 'list'}
            );
        }
    },
    'set-item': {
        hide: true,
        run(message, ...args) {
            const argsArray = getArgsWithMentionRemoved(args);
            const operation = argsArray[0]; 
            const boonString = argsArray.slice(1).join(' ');
            const user = getMentionedUser(message);
            const character = getCharacterByUserID(user.id);
            message.channel.send(character.modifyBoons(operation, 'items', boonString),
                { code: operation === 'list'}
            );
        }
    },
    'save': {
        hide: true,
        run(message) {
            saveGameState();
            message.channel.send(`Game saved!`);
        }
    },
    'load': {
        hide: true,
        run(message) {
            loadGameState();
            message.channel.send(`Game loaded!`);
        }
    },
}