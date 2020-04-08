const poll = require('../commands/poll');
const global = require('../commands/global');
const admin = require('../commands/admin');
const luck = require('../commands/luck');

const strain = require('../commands/rat/strain-rpg/basic')

module.exports = {
    commandGroups: [
        {
            name: 'Global Commands',
            commands: [
                global,
                poll,
                luck
            ],
            context: [/.*/]
        },
        {
            name: 'Admin Only',
            commands: [
                admin
            ],
            context: [/.*/],
            roles: ['Admins'],
        },
        {
            name: 'Strain RPG',
            commands: [
                strain
            ],
            context: ['strain-rpg'],
        }
    ]
}