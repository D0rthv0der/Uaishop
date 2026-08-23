# O que foi implementado (branch paralelo)

Trabalho na branch `feature/zacarius-completar-funcionalidades`, **sem alterar o `main`**.  
PR: https://github.com/D0rthv0der/Uaishop/pull/13

## Catálogo e navegação

- Catálogo de tratores com filtros.
- Comparação de anúncios (destaque visual do pior valor: preço maior e mais horas de uso).
- Favoritos, com alerta de queda de preço por e-mail (quando o Resend estiver configurado).
- Questionário de Apoio à Decisão, passo a passo, para recomendar tratores.
- Sidebar retrátil. **Sair** na base do menu. Perfil ao lado de Publicar anúncio. Fora da sessão: Entrar / Criar conta no catálogo.

## Anúncios (DERS)

- Criar, consultar, editar e **desativar/ativar** anúncios em Meus Anúncios.
- **Não há exclusão** de anúncio: o fluxo é só desativar, para o histórico não sumir.
- Formulário de novo anúncio com marca/modelo do banco, localização (UF + cidade) e no mínimo 2 fotos.

## Banco de dados

- Troca de SQLite para **PostgreSQL**.
- Modelo em **3FN**: Estado e Cidade, Tipo de Serviço, País das marcas, CPF e CNPJ separados no usuário.
- Scripts locais: `npm run db:start`, `db:stop`, `db:pgadmin`, `db:setup`.

## Fotos do anúncio

- **Validação de conteúdo:** a foto precisa parecer um trator ou máquina agrícola. Imagem de carro, pessoa, meme etc. é recusada.
- **Foto única:** a mesma imagem não pode ser reutilizada em outro anúncio (nem repetida no mesmo formulário), para evitar anúncio duplicado. Renomear o arquivo não engana o sistema.
- A checagem roda no servidor. A primeira verificação do dia pode demorar alguns segundos (carrega o modelo de visão).

## Como testar

1. `npm run db:start` (se o PostgreSQL local não estiver no ar)
2. `npm run dev`
3. Login de teste: `usuario@uaishop.com.br` / `usuario123`
4. Publicar anúncio com foto de trator (aceita) e com foto que não é trator (recusa)
5. Tentar a mesma foto de novo (recusa por duplicidade)
