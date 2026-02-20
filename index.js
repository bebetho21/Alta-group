require("dotenv").config()
const fs = require("fs")

const {
Client,
GatewayIntentBits,
EmbedBuilder,
ActionRowBuilder,
ButtonBuilder,
ButtonStyle,
StringSelectMenuBuilder,
ChannelType,
PermissionsBitField,
ModalBuilder,
TextInputBuilder,
TextInputStyle
} = require("discord.js")

const client = new Client({
intents: [
GatewayIntentBits.Guilds,
GatewayIntentBits.GuildMessages,
GatewayIntentBits.MessageContent
]
})

let config = JSON.parse(fs.readFileSync("./ticketConfig.json"))
let tickets = JSON.parse(fs.readFileSync("./tickets.json"))

client.on("ready", () => {
console.log("Alta Group Ticket Online!")
})


// CRIAR CONFIG DO PAINEL
client.on("messageCreate", async (msg) => {

if(msg.content === "!criarticket"){

const modal = new ModalBuilder()
.setCustomId("configTicket")
.setTitle("Configurar Painel")

const titulo = new TextInputBuilder()
.setCustomId("titulo")
.setLabel("Titulo")
.setStyle(TextInputStyle.Short)

const desc = new TextInputBuilder()
.setCustomId("desc")
.setLabel("Descrição")
.setStyle(TextInputStyle.Paragraph)

const foto = new TextInputBuilder()
.setCustomId("foto")
.setLabel("URL da Imagem")
.setStyle(TextInputStyle.Short)

const botao = new TextInputBuilder()
.setCustomId("botao")
.setLabel("Nome do Botão")
.setStyle(TextInputStyle.Short)

modal.addComponents(
new ActionRowBuilder().addComponents(titulo),
new ActionRowBuilder().addComponents(desc),
new ActionRowBuilder().addComponents(foto),
new ActionRowBuilder().addComponents(botao)
)

return msg.author.send({content:"Configure seu painel", components:[]})
.then(()=>msg.author.send({embeds:[],components:[],files:[]}).then(async()=>{
await msg.author.send({modals:[modal]})
}))

}

if(msg.content === "!suporte"){

if(!config.titulo) return msg.reply("Use !criarticket primeiro!")

const embed = new EmbedBuilder()
.setTitle(config.titulo)
.setDescription(config.desc)
.setThumbnail(config.foto)
.setColor("Yellow")

const btn = new ActionRowBuilder().addComponents(
new ButtonBuilder()
.setCustomId("abrirTicket")
.setLabel(config.botao)
.setStyle(ButtonStyle.Primary)
)

msg.channel.send({embeds:[embed],components:[btn]})

}

})


// INTERAÇÕES
client.on("interactionCreate", async (i)=>{


// SALVAR CONFIG
if(i.isModalSubmit() && i.customId === "configTicket"){

config = {
titulo: i.fields.getTextInputValue("titulo"),
desc: i.fields.getTextInputValue("desc"),
foto: i.fields.getTextInputValue("foto"),
botao: i.fields.getTextInputValue("botao")
}

fs.writeFileSync("./ticketConfig.json",JSON.stringify(config,null,2))

return i.reply({content:"Painel salvo! Use !suporte",ephemeral:true})
}


// BOTAO ABRIR
if(i.customId === "abrirTicket"){

const menu = new ActionRowBuilder().addComponents(
new StringSelectMenuBuilder()
.setCustomId("categoria")
.setPlaceholder("Selecione a categoria")
.addOptions([
{label:"Suporte",value:"suporte"},
{label:"Doações",value:"doacao"},
{label:"Denúncias",value:"denuncia"},
{label:"Banimento",value:"ban"}
])
)

return i.reply({content:"Selecione:",components:[menu],ephemeral:true})
}


// ESCOLHER CATEGORIA
if(i.isStringSelectMenu() && i.customId === "categoria"){

const modal = new ModalBuilder()
.setCustomId("assunto_"+i.values[0])
.setTitle("Assunto do Ticket")

const assunto = new TextInputBuilder()
.setCustomId("assunto")
.setLabel("Descreva o motivo")
.setStyle(TextInputStyle.Paragraph)

modal.addComponents(new ActionRowBuilder().addComponents(assunto))

return i.showModal(modal)
}


// CRIAR TICKET
if(i.isModalSubmit() && i.customId.startsWith("assunto_")){

if(tickets[i.user.id])
return i.reply({content:"Você já tem ticket!",ephemeral:true})

const assunto = i.fields.getTextInputValue("assunto")
const id = Math.floor(Math.random()*9999)

const canal = await i.guild.channels.create({
name:`ticket-${id}`,
type:ChannelType.GuildText,
permissionOverwrites:[
{
id:i.guild.id,
deny:[PermissionsBitField.Flags.ViewChannel]
},
{
id:i.user.id,
allow:[
PermissionsBitField.Flags.ViewChannel,
PermissionsBitField.Flags.SendMessages,
PermissionsBitField.Flags.AttachFiles,
PermissionsBitField.Flags.EmbedLinks
]
}
]
})

tickets[i.user.id]=canal.id
fs.writeFileSync("./tickets.json",JSON.stringify(tickets,null,2))

const embed = new EmbedBuilder()
.setTitle("Atendimento Alta Group")
.setDescription(`
Olá ${i.user}

Categoria: ${i.customId.split("_")[1]}

ID: ${id}

Assunto:
${assunto}
`)
.setColor("Yellow")

const btn = new ActionRowBuilder().addComponents(
new ButtonBuilder()
.setCustomId("fechar")
.setLabel("Fechar Ticket")
.setStyle(ButtonStyle.Danger)
)

canal.send({embeds:[embed],components:[btn]})

i.reply({
content:`Ticket criado!`,
ephemeral:true,
components:[
new ActionRowBuilder().addComponents(
new ButtonBuilder()
.setLabel("Ir para o Ticket")
.setURL(`https://discord.com/channels/${i.guild.id}/${canal.id}`)
.setStyle(ButtonStyle.Link)
)
]
})

}

})


// FECHAR
client.on("interactionCreate", async(i)=>{

if(i.customId === "fechar"){

delete tickets[i.user.id]
fs.writeFileSync("./tickets.json",JSON.stringify(tickets,null,2))

i.channel.delete()

}

})

client.login(process.env.TOKEN)