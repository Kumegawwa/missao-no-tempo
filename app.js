const DB = {
    get: (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set: (key, value) => { localStorage.setItem(key, JSON.stringify(value)); },
    getUsers: () => DB.get('mnt_users') || [],
    setUsers: (u) => DB.set('mnt_users', u),
    getActiveUser: () => DB.get('mnt_activeUser'),
    setActiveUser: (u) => DB.set('mnt_activeUser', u),
    clearActiveUser: () => localStorage.removeItem('mnt_activeUser'),
    getRooms: () => DB.get('mnt_rooms') || [],
    setRooms: (r) => DB.set('mnt_rooms', r),
    getSettings: () => DB.get('mnt_settings') || { daltonicoMode: false },
    setSettings: (s) => DB.set('mnt_settings', s),
};

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

let toastTimer = null;
function showToast(msg, type = '') {
    const t = document.getElementById('toast');
    t.textContent = msg; t.className = 'toast show ' + type;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast'; }, 3200);
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if(id !== 'tela-gameplay') document.removeEventListener('keydown', handlePhysicalKeyboard);
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function applySettings() {
    const s = DB.getSettings();
    document.body.classList.toggle('daltonico', !!s.daltonicoMode);
    const toggleEl = document.getElementById('daltonico-toggle');
    if (toggleEl) toggleEl.checked = !!s.daltonicoMode;
}

function salvarOpcoes() {
    const s = DB.getSettings();
    s.daltonicoMode = document.getElementById('daltonico-toggle').checked;
    DB.setSettings(s);
    applySettings();
    showToast('Opções salvas!', 'success');
}

function entrar(tipo) {
    const nome = document.getElementById('login-nome').value.trim();
    if (!nome) return showToast('Digite seu nome.', 'error');
  
    const users = DB.getUsers();
    let user = users.find(u => u.nome.toLowerCase() === nome.toLowerCase() && u.tipo === tipo);
    if (!user) { 
        const mockVisitas = tipo === 'aluno' ? ['HIST01', 'WAR20X', 'REVFRA', 'INDEP7'] : [];
        user = { id: uid(), nome, tipo, salasVisitadas: mockVisitas }; 
        users.push(user); 
        DB.setUsers(users); 
    }
    DB.setActiveUser(user);
  
    if (tipo === 'professor') {
        document.getElementById('prof-nome-topbar').textContent = 'Prof. ' + nome;
        initProfessorDashboard(); 
        showScreen('tela-professor');
    } else {
        document.getElementById('aluno-menu-saudacao').textContent = 'Viajante ' + nome;
        showScreen('tela-aluno-menu');
    }
}
  
function logout() { DB.clearActiveUser(); document.getElementById('login-nome').value = ''; showScreen('tela-login'); }

function irParaOpcoes() {
    const user = DB.getActiveUser();
    const origem = user?.tipo === 'professor' ? 'tela-professor' : 'tela-aluno-menu';
    document.getElementById('opcoes-voltar-btn').onclick = () => showScreen(origem);
    showScreen('tela-opcoes');
}

function irParaCreditos() {
    const user = DB.getActiveUser();
    const origem = user?.tipo === 'professor' ? 'tela-professor' : 'tela-aluno-menu';
    document.getElementById('creditos-voltar-btn').onclick = () => showScreen(origem);
    showScreen('tela-creditos');
}

function irParaMissoes() {
    renderizarSalasAluno();
    showScreen('tela-aluno-missoes');
}

function voltarParaMenuAluno() {
    showScreen('tela-aluno-menu');
}
  
let pairCount = 0;

function initProfessorDashboard() {
    pairCount = 0;
    document.getElementById('tema-sala').value = '';
    document.getElementById('perguntas-container').innerHTML = '';
    adicionarPar(); adicionarPar(); adicionarPar();
    renderizarSalasProfessor();
}

function renderizarSalasProfessor() {
    const user = DB.getActiveUser();
    const listCard = document.getElementById('prof-salas-list');
    const rooms = DB.getRooms();

    if (rooms.length === 0) { listCard.style.display = 'none'; return; }
    listCard.style.display = 'block';
    
    const divMinhas = document.getElementById('lista-salas-minhas');
    const divOutros = document.getElementById('lista-salas-outros');
    const divMock = document.getElementById('lista-salas-mock');
    
    divMinhas.innerHTML = ''; divOutros.innerHTML = ''; divMock.innerHTML = '';

    [...rooms].reverse().forEach(sala => {
        const div = document.createElement('div');
        div.className = 'room-list-item';
        
        let colorClass = 'badge-other';
        let subText = `Criada por: ${sala.criadorNome || 'Anônimo'}`;

        if (sala.criadorId === 'MOCK') { colorClass = 'badge-mock'; subText = 'Dados Integrados do Sistema'; } 
        else if (sala.criadorId === user.id) { colorClass = 'badge-own'; subText = 'Criada por você'; }

        div.innerHTML = `
            <div class="room-list-info" style="flex:1;">
                <strong class="${colorClass}">${sala.codigoSala}</strong>
                <span style="color:#fff; font-weight:600;">${sala.tema}</span>
                <br><span>${sala.perguntas.length} perguntas | ${subText}</span>
            </div>
            <div class="room-actions-col">
                <button class="btn btn-secondary btn-sm" onclick="copiarCodigo('${sala.codigoSala}')">Copiar</button>
                <button class="btn btn-gold btn-sm" onclick="abrirRankingFinalPorCodigo('${sala.codigoSala}')">🏆 Rank</button>
            </div>
        `;

        if (sala.criadorId === 'MOCK') divMock.appendChild(div);
        else if (sala.criadorId === user.id) divMinhas.appendChild(div);
        else divOutros.appendChild(div);
    });

    divMinhas.previousElementSibling.style.display = divMinhas.innerHTML ? 'flex' : 'none';
    divOutros.previousElementSibling.style.display = divOutros.innerHTML ? 'flex' : 'none';
    divMock.previousElementSibling.style.display = divMock.innerHTML ? 'flex' : 'none';
}

function copiarCodigo(code) { navigator.clipboard.writeText(code).then(() => showToast('Código copiado: ' + code, 'success')); }
  
function adicionarPar() {
    pairCount++; const n = pairCount;
    const div = document.createElement('div'); div.className = 'question-pair'; div.id = 'pair-' + n;
    div.innerHTML = `
        <div style="font-size:0.7rem; color:var(--accent-cyan); margin-bottom:0.5rem">PERGUNTA ${n}</div>
        <input type="text" id="pq-${n}" placeholder="A pergunta da cruzadinha..." style="margin-bottom:10px;">
        <input type="text" id="rp-${n}" placeholder="Resposta (Uma palavra)" maxlength="20">
    `;
    document.getElementById('perguntas-container').appendChild(div);
}

function salvarSala() {
    const tema = document.getElementById('tema-sala').value.trim();
    if (!tema) return showToast('Informe o tema da sala.', 'error');
  
    const perguntas = [];
    document.querySelectorAll('.question-pair').forEach(par => {
        const idNum = par.id.replace('pair-', '');
        const p = document.getElementById('pq-' + idNum).value.trim();
        const r = document.getElementById('rp-' + idNum).value.trim().toUpperCase().replace(/\s+/g, '');
        if (p && r) perguntas.push({ id: uid(), pergunta: p, resposta: r });
    });
  
    if (perguntas.length < 3) return showToast('Preencha no mínimo 3 pares válidos.', 'error');
  
    const user = DB.getActiveUser();
    let code = generateRoomCode();
    const rooms = DB.getRooms();
    
    while(rooms.find(r => r.codigoSala === code)) code = generateRoomCode();

    rooms.push({ id: uid(), codigoSala: code, tema, perguntas, criadorId: user.id, criadorNome: user.nome, leaderboard: [] });
    DB.setRooms(rooms);
  
    document.getElementById('modal-code').textContent = code;
    document.getElementById('modal-overlay').classList.add('open');
    document.getElementById('modal-code').onclick = () => copiarCodigo(code);
    renderizarSalasProfessor();
}

function closeModal() { 
    document.getElementById('modal-overlay').classList.remove('open'); 
    pairCount = 0; document.getElementById('tema-sala').value = ''; document.getElementById('perguntas-container').innerHTML = '';
    adicionarPar(); adicionarPar(); adicionarPar();
}

function renderizarSalasAluno() {
    const user = DB.getActiveUser();
    const allRooms = DB.getRooms();
    const container = document.getElementById('lista-salas-aluno');
    container.innerHTML = '';

    const visitedCodes = user.salasVisitadas || [];
    const myRooms = allRooms.filter(r => visitedCodes.includes(r.codigoSala) || r.criadorId === 'MOCK');

    if(myRooms.length === 0) {
        container.innerHTML = '<p class="text-muted text-center mt-2">Nenhuma missão encontrada. Digite um código acima para começar!</p>';
        return;
    }

    [...myRooms].reverse().forEach(sala => {
        const maxScore = sala.perguntas.length * 150;
        const div = document.createElement('div');
        div.className = 'room-list-item';
        div.innerHTML = `
            <div class="room-list-info" style="flex:1;">
                <strong class="${sala.criadorId === 'MOCK' ? 'badge-mock' : 'badge-other'}">${sala.codigoSala}</strong>
                <span style="color:#fff; font-weight:600; font-size:1.1rem; display:block; margin: 0.3rem 0;">${sala.tema}</span>
                <span style="color: var(--accent-gold);">★ Max: ${maxScore} pts</span>
            </div>
            <div class="room-actions-col">
                <button class="btn btn-primary btn-sm" onclick="iniciarJogoCodyCrossPorCodigo('${sala.codigoSala}')">▶ Jogar</button>
                <button class="btn btn-secondary btn-sm" onclick="abrirRankingFinalPorCodigo('${sala.codigoSala}')">🏆 Rank</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function entrarNaSala() {
    const code = document.getElementById('codigo-sala-input').value.trim().toUpperCase();
    if (!code) return;
    const sala = DB.getRooms().find(r => r.codigoSala === code);
    if (!sala) return showToast('Sala não encontrada.', 'error');

    const user = DB.getActiveUser();
    if (!user.salasVisitadas) user.salasVisitadas = [];
    if (!user.salasVisitadas.includes(code)) {
        user.salasVisitadas.push(code);
        const users = DB.getUsers();
        const idx = users.findIndex(u => u.id === user.id);
        if(idx !== -1) users[idx] = user;
        DB.setUsers(users);
        DB.setActiveUser(user);
    }
    document.getElementById('codigo-sala-input').value = '';
    iniciarJogoCodyCross(sala);
}

function iniciarJogoCodyCrossPorCodigo(code) {
    const sala = DB.getRooms().find(r => r.codigoSala === code);
    if(sala) iniciarJogoCodyCross(sala);
}

let gameState = {
    sala: null, score: 0, gridData: [], activeRowIdx: 0, activeColIdx: 0, solvedCount: 0,
    startTime: 0, timeElapsed: 0, timerInterval: null
};

const TECLADO_LETRAS = [
    ['Q','W','E','R','T','Y','U','I','O','P'],
    ['A','S','D','F','G','H','J','K','L'],
    ['Z','X','C','V','B','N','M', '⌫']
];

function calcularMultiplicador(segundos) {
    if (segundos <= 60) return 1.5;   
    if (segundos <= 120) return 1.0;  
    if (segundos <= 180) return 0.8;  
    return 0.5;                       
}

function iniciarJogoCodyCross(sala) {
    clearInterval(gameState.timerInterval);
    gameState = { sala, score: 0, gridData: [], activeRowIdx: 0, activeColIdx: 0, solvedCount: 0, startTime: Date.now(), timeElapsed: 0, timerInterval: null };
    
    document.getElementById('gameplay-tema').textContent = sala.tema;
    document.getElementById('gameplay-score').textContent = '0';
    document.getElementById('gameplay-timer').textContent = '00:00';
    document.getElementById('mission-complete-banner').classList.remove('visible');
    
    document.getElementById('cody-grid-container').style.display = 'flex';
    document.getElementById('clue-panel').style.display = 'flex';
    document.getElementById('keyboard').style.display = 'flex';

    const container = document.getElementById('cody-grid-container');
    container.innerHTML = '';
    
    const isMock = sala.criadorId === 'MOCK';

    sala.perguntas.forEach((q, rIdx) => {
        gameState.gridData.push(new Array(q.resposta.length).fill(''));
        const rowDiv = document.createElement('div');
        rowDiv.className = 'cody-row';
        rowDiv.id = `crow-${rIdx}`;
        rowDiv.onclick = () => selecionarLinha(rIdx);

        for(let cIdx = 0; cIdx < q.resposta.length; cIdx++) {
            const cell = document.createElement('div');
            cell.className = 'cody-cell';
            cell.id = `ccell-${rIdx}-${cIdx}`;
            if(isMock) cell.innerHTML = `<span class="cell-hint">${q.resposta[cIdx]}</span>`;
            rowDiv.appendChild(cell);
        }
        container.appendChild(rowDiv);
    });

    renderizarTeclado();
    selecionarLinha(0);
    showScreen('tela-gameplay');
    document.addEventListener('keydown', handlePhysicalKeyboard);

    gameState.timerInterval = setInterval(() => {
        gameState.timeElapsed = Math.floor((Date.now() - gameState.startTime) / 1000);
        document.getElementById('gameplay-timer').textContent = formatTime(gameState.timeElapsed);
        
        const mult = calcularMultiplicador(gameState.timeElapsed);
        const badge = document.getElementById('clue-multiplier');
        badge.textContent = `${mult.toFixed(1)}x`;
        badge.style.color = mult === 1.5 ? '#22c55e' : (mult < 1.0 ? '#ef4444' : 'var(--accent-gold)');
        badge.style.borderColor = badge.style.color;
    }, 1000);
}

function renderizarTeclado() {
    const kbContainer = document.getElementById('keyboard');
    kbContainer.innerHTML = '';
    TECLADO_LETRAS.forEach(linha => {
        const rowDiv = document.createElement('div'); rowDiv.className = 'kb-row';
        linha.forEach(tecla => {
            const btn = document.createElement('div'); btn.className = `kb-key ${tecla === '⌫' ? 'wide' : ''}`;
            btn.textContent = tecla === '⌫' ? 'APAGAR' : tecla; btn.onclick = () => handleKey(tecla);
            rowDiv.appendChild(btn);
        });
        kbContainer.appendChild(rowDiv);
    });
}

function selecionarLinha(rIdx) {
    if (document.getElementById(`crow-${rIdx}`).classList.contains('solved')) return;
    document.querySelectorAll('.cody-row').forEach(r => r.classList.remove('active'));
    document.querySelectorAll('.cody-cell').forEach(c => c.classList.remove('focus'));

    gameState.activeRowIdx = rIdx;
    let firstEmpty = gameState.gridData[rIdx].indexOf('');
    gameState.activeColIdx = firstEmpty === -1 ? gameState.gridData[rIdx].length - 1 : firstEmpty;

    document.getElementById(`crow-${rIdx}`).classList.add('active');
    document.getElementById(`ccell-${rIdx}-${gameState.activeColIdx}`).classList.add('focus');
    document.getElementById('clue-number').textContent = rIdx + 1;
    document.getElementById('clue-text').textContent = gameState.sala.perguntas[rIdx].pergunta;
}

function handlePhysicalKeyboard(e) {
    if(e.key === 'Backspace') handleKey('⌫');
    else if(/^[a-zA-ZçÇ]$/.test(e.key)) handleKey(e.key.toUpperCase());
}

function handleKey(tecla) {
    const rIdx = gameState.activeRowIdx, cIdx = gameState.activeColIdx;
    if (tecla === '⌫') {
        if (gameState.gridData[rIdx][cIdx] !== '') gameState.gridData[rIdx][cIdx] = '';
        else if (cIdx > 0) { gameState.activeColIdx--; gameState.gridData[rIdx][gameState.activeColIdx] = ''; }
    } else {
        gameState.gridData[rIdx][cIdx] = tecla;
        if (cIdx < gameState.sala.perguntas[rIdx].resposta.length - 1) gameState.activeColIdx++;
    }
    atualizarVisualGrid();
    if (!gameState.gridData[rIdx].includes('')) validarLinha(rIdx);
}

function atualizarVisualGrid() {
    const isMock = gameState.sala.criadorId === 'MOCK';
    gameState.gridData.forEach((row, rIdx) => {
        row.forEach((letra, cIdx) => {
            const cell = document.getElementById(`ccell-${rIdx}-${cIdx}`);
            const letraCorreta = gameState.sala.perguntas[rIdx].resposta[cIdx];
            
            if (letra === '') {
                if(isMock) cell.innerHTML = `<span class="cell-hint">${letraCorreta}</span>`;
                else cell.innerHTML = ``;
            } else {
                cell.innerHTML = `<span>${letra}</span>`;
            }
            
            cell.classList.remove('focus');
            if (rIdx === gameState.activeRowIdx && cIdx === gameState.activeColIdx) cell.classList.add('focus');
        });
    });
}

function validarLinha(rIdx) {
    const respostaCerta = gameState.sala.perguntas[rIdx].resposta;
    const respostaDigitada = gameState.gridData[rIdx].join('');
    const rowDiv = document.getElementById(`crow-${rIdx}`);

    if (respostaDigitada === respostaCerta) {
        rowDiv.classList.add('solved'); rowDiv.classList.remove('active');
        
        const multiplier = calcularMultiplicador(gameState.timeElapsed);
        const pontosGanhos = Math.round(100 * multiplier);
        gameState.score += pontosGanhos;
        
        document.getElementById('gameplay-score').textContent = gameState.score;
        gameState.solvedCount++;

        if (gameState.solvedCount === gameState.sala.perguntas.length) finalizarPartida();
        else {
            let prox = (rIdx + 1) % gameState.sala.perguntas.length;
            while(document.getElementById(`crow-${prox}`).classList.contains('solved')) prox = (prox + 1) % gameState.sala.perguntas.length;
            selecionarLinha(prox);
        }
    } else {
        rowDiv.classList.add('error');
        setTimeout(() => {
            rowDiv.classList.remove('error');
            gameState.gridData[rIdx] = new Array(respostaCerta.length).fill('');
            gameState.activeColIdx = 0;
            atualizarVisualGrid();
        }, 500);
    }
}

function finalizarPartida() {
    clearInterval(gameState.timerInterval);
    setTimeout(() => {
        document.getElementById('cody-grid-container').style.display = 'none';
        document.getElementById('clue-panel').style.display = 'none';
        document.getElementById('keyboard').style.display = 'none';
        document.getElementById('mission-complete-banner').classList.add('visible');
    }, 600);

    const user = DB.getActiveUser();
    const rooms = DB.getRooms();
    const roomIndex = rooms.findIndex(r => r.id === gameState.sala.id);
    
    if (roomIndex !== -1) {
        const room = rooms[roomIndex];
        if (!room.leaderboard) room.leaderboard = [];
        
        const existingEntry = room.leaderboard.find(l => l.nome === user.nome);
        if (existingEntry) {
            if (gameState.score > existingEntry.score || (gameState.score === existingEntry.score && gameState.timeElapsed < existingEntry.time)) {
                existingEntry.score = gameState.score;
                existingEntry.time = gameState.timeElapsed;
            }
        } else {
            room.leaderboard.push({ nome: user.nome, score: gameState.score, time: gameState.timeElapsed });
        }
        DB.setRooms(rooms);
    }
}

function abandonarPartida() { clearInterval(gameState.timerInterval); voltarAoMenu(); }

function voltarAoMenu() {
    document.getElementById('codigo-sala-input').value = '';
    const user = DB.getActiveUser();
    if (user?.tipo === 'professor') {
        renderizarSalasProfessor();
        showScreen('tela-professor');
    } else {
        renderizarSalasAluno();
        showScreen('tela-aluno-missoes');
    }
}


function abrirRankingFinalPorCodigo(code) {
    const sala = DB.getRooms().find(r => r.codigoSala === code);
    if(sala) abrirRankingFinal(sala);
}

function abrirRankingFinal(salaParam) {
    const room = salaParam || DB.getRooms().find(r => r.id === gameState.sala.id);
    if(!room) return;
    
    document.getElementById('ranking-tema').textContent = room.tema;
    document.getElementById('ranking-codigo').textContent = `Código: ${room.codigoSala}`;
    
    const container = document.getElementById('ranking-list-container');
    container.innerHTML = '';

    if (!room.leaderboard || room.leaderboard.length === 0) {
        container.innerHTML = '<p class="text-center text-muted mt-2" style="padding: 2rem;">Nenhum viajante completou esta missão ainda.</p>';
    } else {
        const sorted = room.leaderboard.sort((a, b) => b.score - a.score || a.time - b.time);
        sorted.forEach((entry, idx) => {
            const row = document.createElement('div');
            row.className = 'ranking-row';
            let posClass = '';
            if (idx === 0) posClass = 'pos-1';
            else if (idx === 1) posClass = 'pos-2';
            else if (idx === 2) posClass = 'pos-3';

            row.innerHTML = `
                <div class="rank-pos ${posClass}">#${idx + 1}</div>
                <div class="rank-name">${entry.nome}</div>
                <div class="rank-time">⏱ ${formatTime(entry.time)}</div>
                <div class="rank-score">⭐ ${entry.score} pts</div>
            `;
            container.appendChild(row);
        });
    }
    showScreen('tela-ranking');
}

function popularBancoDeDadosMock() {
    let users = DB.getUsers();
    let rooms = DB.getRooms();

    const mockNames = [
        "Adriana Bastos Da Costa", "Lucas Kumegawa de Godoi", "Tales Bacarin Lopes", 
        "Conrado Rezende Correia Neto", "Diogo Henrique da Silva", "João Victor Alvarez Pinto", 
        "Joao Victor Correa de Lima", "Julia Vitoria Medeiros de Almeida", "Kauan de Jesus Sena Souza", 
        "Maria Quitéria Araújo Pereira", "Murilo Hitoshi Kumegawa", "Murilo Melo Schlichting", 
        "Tiago Reginato Koligowski", "Yasmin Cristini Lopes Oliveira", "Kauan Dobner Gafo", "Bruno Franco Dziekanski"
    ];

    // 1. Criar Professora
    if (!users.find(u => u.nome === 'Adriana Bastos Da Costa')) {
        users.push({ id: uid(), nome: 'Adriana Bastos Da Costa', tipo: 'professor' });
    }

    // 2. Criar Alunos 
    let alunosAlterados = false;
    mockNames.slice(1).forEach(nome => {
        let user = users.find(u => u.nome === nome && u.tipo === 'aluno');
        if (!user) {
            users.push({ id: uid(), nome: nome, tipo: 'aluno', salasVisitadas: ['HIST01', 'WAR20X', 'REVFRA', 'INDEP7'] });
            alunosAlterados = true;
        } else {
            if(!user.salasVisitadas) user.salasVisitadas = [];
            ['HIST01', 'WAR20X', 'REVFRA', 'INDEP7'].forEach(c => {
                if(!user.salasVisitadas.includes(c)) { user.salasVisitadas.push(c); alunosAlterados = true; }
            });
        }
    });
    if(alunosAlterados || users.length <= 1) DB.setUsers(users);

    const mockCodes = ['HIST01', 'WAR20X', 'REVFRA', 'INDEP7'];
    rooms = rooms.filter(r => !mockCodes.includes(r.codigoSala) && r.criadorId !== 'MOCK' && r.criadorId !== undefined && r.criadorId !== null);

    const mockProps = { criadorId: 'MOCK', criadorNome: 'Prof. Sistema' };
    const salasExemplo = [
        {
            id: uid(), codigoSala: 'HIST01', tema: 'Brasil Colonial', ...mockProps,
            perguntas: [
                { id: uid(), pergunta: 'Escreveu a carta relatando o descobrimento do Brasil.', resposta: 'CAMINHA' },
                { id: uid(), pergunta: 'Primeira riqueza natural explorada na costa.', resposta: 'PAUBRASIL' },
                { id: uid(), pergunta: 'Navegador português que comandou a frota de 1500.', resposta: 'CABRAL' },
                { id: uid(), pergunta: 'Sistema de divisão de terras adotado pela coroa portuguesa.', resposta: 'CAPITANIAS' }
            ]
        },
        {
            id: uid(), codigoSala: 'WAR20X', tema: 'Segunda Guerra Mundial', ...mockProps,
            perguntas: [
                { id: uid(), pergunta: 'País invadido pela Alemanha em 1 de setembro de 1939.', resposta: 'POLONIA' },
                { id: uid(), pergunta: 'Famoso primeiro-ministro britânico durante o conflito.', resposta: 'CHURCHILL' },
                { id: uid(), pergunta: 'Uma das cidades japonesas atingidas pela bomba atômica.', resposta: 'HIROSHIMA' },
                { id: uid(), pergunta: 'Batalha naval decisiva no Pacífico em 1942.', resposta: 'MIDWAY' }
            ]
        },
        {
            id: uid(), codigoSala: 'REVFRA', tema: 'Revolução Francesa', ...mockProps,
            perguntas: [
                { id: uid(), pergunta: 'Prisão cuja queda marcou o início da Revolução.', resposta: 'BASTILHA' },
                { id: uid(), pergunta: 'Líder jacobino associado à fase do Terror.', resposta: 'ROBESPIERRE' },
                { id: uid(), pergunta: 'Monarca francês guilhotinado em 1793.', resposta: 'LUISXVI' },
                { id: uid(), pergunta: 'Lema da revolução: Liberdade, Igualdade e...', resposta: 'FRATERNIDADE' }
            ]
        },
        {
            id: uid(), codigoSala: 'INDEP7', tema: 'Independência do Brasil', ...mockProps,
            perguntas: [
                { id: uid(), pergunta: 'Rio onde foi proclamada a independência.', resposta: 'IPIRANGA' },
                { id: uid(), pergunta: 'Príncipe regente que proclamou a independência.', resposta: 'PEDRO' },
                { id: uid(), pergunta: 'Mês em que é comemorada a independência.', resposta: 'SETEMBRO' },
                { id: uid(), pergunta: 'José Bonifácio é conhecido como o ______ da Independência.', resposta: 'PATRIARCA' }
            ]
        }
    ];

    salasExemplo.forEach(sala => {
        const numQ = sala.perguntas.length;
        const shuffledNames = [...mockNames].sort(() => 0.5 - Math.random()).slice(0, 7);
        const leaderboards = [];
        
        shuffledNames.forEach((nomeViajante, idx) => {
            const tempoBase = 40 + (idx * 20) + Math.floor(Math.random() * 10);
            
            let mult = 0.5;
            if (tempoBase <= 60) mult = 1.5;
            else if (tempoBase <= 120) mult = 1.0;
            else if (tempoBase <= 180) mult = 0.8;
            
            leaderboards.push({
                nome: nomeViajante,
                time: tempoBase,
                score: Math.round(numQ * 100 * mult)
            });
        });
        sala.leaderboard = leaderboards;
    });

    rooms.push(...salasExemplo);
    DB.setRooms(rooms);
}

(function boot() {
    popularBancoDeDadosMock();
    applySettings();
    const user = DB.getActiveUser();
    if (!user) { showScreen('tela-login'); return; }
    if (user.tipo === 'professor') { 
        document.getElementById('prof-nome-topbar').textContent = 'Prof. ' + user.nome; 
        initProfessorDashboard(); 
        showScreen('tela-professor'); 
    } else { 
        document.getElementById('aluno-menu-saudacao').textContent = 'Viajante ' + user.nome; 
        showScreen('tela-aluno-menu'); 
    }
})();