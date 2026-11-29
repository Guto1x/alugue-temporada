/*
  DADOS DOS APARTAMENTOS. Este é o único arquivo a editar para trocar as informações.

  TUDO AQUI É EXEMPLO: nomes, preços, notas, textos e a divisão das fotos.

  - fotos: ficam em assets/img/apartamentos. A primeira é a capa, usada na pilha.
    Formato ideal: 960 x 1080 px. Com uma foto só, as setas não aparecem.
  - reservar e detalhes: link de cada botão. Vazio = botão sem destino.
*/
(() => {
  const exemplo = {
    preco: 'R$ 000',
    nota: '0,0',
    descricao: 'Descrição curta do apartamento, em até duas linhas, com o que ele tem de melhor.',
    hospedes: '0 hóspedes',
    destaque: 'Destaque do apartamento',
    comodidade: 'Comodidade principal',
    endereco: 'Bairro, cidade',
    reservar: '',
    detalhes: '',
  };

  const foto = (arquivo, descricao) => ({ arquivo: `assets/img/apartamentos/${arquivo}.webp`, descricao });
  const salaAmpla = foto('sala-ampla', 'Sala ampla com sofá e mesas de centro de madeira');
  const entrada = foto('entrada', 'Hall de entrada com poltronas e tapete');
  const mesa = foto('mesa-de-jantar', 'Mesa de jantar oval sob um lustre de anéis');
  const living = foto('living', 'Living com sofá branco e painel de TV');
  const jantar = foto('sala-de-jantar', 'Sala de jantar com lustres de cristal');
  const sinuca = foto('sinuca', 'Mesa de sinuca ao lado da sala');
  const jacuzzi = foto('jacuzzi', 'Jacuzzi ao ar livre com deck de madeira');
  const cobertura = foto('cobertura', 'Cobertura com mesa e espreguiçadeiras');
  const quarto = foto('quarto', 'Quarto com cama de casal');
  const cozinha = foto('cozinha', 'Cozinha com cooktop e churrasqueira');
  const estar = foto('sala-de-estar', 'Sala de estar com sofás e plantas');

  window.APARTAMENTOS = [
    { ...exemplo, nome: 'Apartamento 01', fotos: [salaAmpla, entrada, mesa] },
    { ...exemplo, nome: 'Apartamento 02', fotos: [jacuzzi, cobertura, quarto] },
    { ...exemplo, nome: 'Apartamento 03', fotos: [jantar, living, cozinha] },
    { ...exemplo, nome: 'Apartamento 04', fotos: [sinuca, estar, cozinha] },
    { ...exemplo, nome: 'Apartamento 05', fotos: [quarto, estar, cobertura] },
    { ...exemplo, nome: 'Apartamento 06', fotos: [living, jantar, quarto] },
    { ...exemplo, nome: 'Apartamento 07', fotos: [cozinha, sinuca, jantar] },
    { ...exemplo, nome: 'Apartamento 08', fotos: [estar, quarto, jacuzzi] },
  ];
})();
