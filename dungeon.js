// Theme system
const themes = {
    classic: {
        name: 'Classic Dungeon',
        colors: {
            wall: '#333333',
            floor: '#cccccc',
            corridor: '#888888',
            door: '#ffaa00',
            trap: '#ff4444',
            treasure: '#ffff00',
            monster: '#ff00ff'
        },
        symbols: {
            trap: '⚠',
            treasure: '💰',
            monster: '👹'
        }
    },
    ice: {
        name: 'Ice Cave',
        colors: {
            wall: '#4a6fa5',
            floor: '#d6e7ff',
            corridor: '#9bb9e8',
            door: '#87ceeb',
            trap: '#4169e1',
            treasure: '#e0ffff',
            monster: '#191970'
        },
        symbols: {
            trap: '❄',
            treasure: '💎',
            monster: '🧊'
        }
    },
    fire: {
        name: 'Fire Dungeon',
        colors: {
            wall: '#8B0000',
            floor: '#FF6347',
            corridor: '#DC143C',
            door: '#FFD700',
            trap: '#FF0000',
            treasure: '#FFA500',
            monster: '#B22222'
        },
        symbols: {
            trap: '🔥',
            treasure: '🔥',
            monster: '👿'
        }
    },
    nature: {
        name: 'Nature Cave',
        colors: {
            wall: '#2F4F2F',
            floor: '#90EE90',
            corridor: '#228B22',
            door: '#8FBC8F',
            trap: '#6B8E23',
            treasure: '#FFFF00',
            monster: '#556B2F'
        },
        symbols: {
            trap: '🌿',
            treasure: '🌟',
            monster: '🐺'
        }
    }
};

// Dungeon Generator using Binary Space Partitioning (BSP)
class DungeonGenerator {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 80; // Grid width
        this.height = 60; // Grid height
        this.cellSize = 10; // Pixels per grid cell
        this.grid = [];
        this.rooms = [];
        this.corridors = [];
        
        // Interactive controls
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        this.minScale = 0.3;
        this.maxScale = 3;
        
        // Cell types
        this.WALL = 0;
        this.FLOOR = 1;
        this.CORRIDOR = 2;
        this.DOOR = 3;
        this.TRAP = 4;
        this.TREASURE = 5;
        this.MONSTER = 6;
        
        // Content data
        this.content = new Map(); // Maps "x,y" to content objects
        
        // Configurable generation parameters
        this.minRoomSize = 6;
        this.maxRoomSize = 15;
        this.maxDepth = 8;
        this.contentMultiplier = 1.0;
        
        // Theme support
        this.theme = themes.classic;
        
        this.initGrid();
        this.setupControls();
    }
    
    initGrid() {
        // Initialize with all walls
        this.grid = [];
        for (let y = 0; y < this.height; y++) {
            this.grid[y] = [];
            for (let x = 0; x < this.width; x++) {
                this.grid[y][x] = this.WALL;
            }
        }
    }

    setupControls() {
        // Mouse wheel zoom
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            const zoom = e.deltaY > 0 ? 0.9 : 1.1;
            const newScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * zoom));
            
            if (newScale !== this.scale) {
                // Zoom toward mouse position
                const worldX = (mouseX - this.offsetX) / this.scale;
                const worldY = (mouseY - this.offsetY) / this.scale;
                
                this.scale = newScale;
                this.offsetX = mouseX - worldX * this.scale;
                this.offsetY = mouseY - worldY * this.scale;
                
                this.render();
            }
        });
        
        // Mouse drag to pan
        this.canvas.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            this.canvas.style.cursor = 'grabbing';
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.clientX - this.lastMouseX;
                const deltaY = e.clientY - this.lastMouseY;
                
                this.offsetX += deltaX;
                this.offsetY += deltaY;
                
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                
                this.render();
            }
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
            this.canvas.style.cursor = 'grab';
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
            this.canvas.style.cursor = 'default';
        });
        
        // Set default cursor
        this.canvas.style.cursor = 'grab';
        
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            switch(e.key) {
                case 'r':
                case 'R':
                    this.generate();
                    break;
                case '0':
                    this.resetView();
                    break;
                case '+':
                case '=':
                    this.zoomIn();
                    break;
                case '-':
                    this.zoomOut();
                    break;
            }
        });
    }

    zoomIn() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const worldX = (centerX - this.offsetX) / this.scale;
        const worldY = (centerY - this.offsetY) / this.scale;
        
        this.scale = Math.min(this.maxScale, this.scale * 1.2);
        this.offsetX = centerX - worldX * this.scale;
        this.offsetY = centerY - worldY * this.scale;
        this.render();
    }

    zoomOut() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const worldX = (centerX - this.offsetX) / this.scale;
        const worldY = (centerY - this.offsetY) / this.scale;
        
        this.scale = Math.max(this.minScale, this.scale * 0.8);
        this.offsetX = centerX - worldX * this.scale;
        this.offsetY = centerY - worldY * this.scale;
        this.render();
    }

    resetView() {
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.render();
    }
    
    // BSP Node for recursive space partitioning
    class BSPNode {
        constructor(x, y, width, height) {
            this.x = x;
            this.y = y;
            this.width = width;
            this.height = height;
            this.left = null;
            this.right = null;
            this.room = null;
        }
    }
    
    // Generate dungeon using BSP algorithm
    generate() {
        console.log("Generating new dungeon...");
        this.initGrid();
        this.rooms = [];
        this.corridors = [];
        this.content.clear();
        
        // Create root node covering entire dungeon area
        const root = new this.BSPNode(1, 1, this.width - 2, this.height - 2);
        
        // Split the space recursively
        this.splitNode(root, 0, this.maxDepth);
        
        // Create rooms in leaf nodes
        this.createRooms(root);
        
        // Connect rooms with corridors
        this.createCorridors(root);
        
        // Generate content (traps, treasures, monsters)
        this.generateContent();
        
        // Render the dungeon
        this.render();
        
        console.log(`Generated dungeon with ${this.rooms.length} rooms and ${this.corridors.length} corridors`);
        
        // Calculate total corridor length
        const totalCorridorCells = this.corridors.reduce((sum, c) => sum + c.cells, 0);
        console.log(`Total corridor cells: ${totalCorridorCells}`);
        
        // Count doors
        let doorCount = 0;
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.grid[y][x] === this.DOOR) doorCount++;
            }
        }
        console.log(`Doors placed: ${doorCount}`);
    }
    
    splitNode(node, depth, maxDepth) {
        if (depth >= maxDepth) return false;
        
        // Don't split if too small
        if (node.width < 8 || node.height < 8) return false;
        
        // Randomly choose horizontal or vertical split
        const horizontal = Math.random() > 0.5;
        
        if (horizontal) {
            if (node.height < 10) return false;
            const splitY = Math.floor(node.height * 0.3) + Math.floor(Math.random() * (node.height * 0.4));
            node.left = new this.BSPNode(node.x, node.y, node.width, splitY);
            node.right = new this.BSPNode(node.x, node.y + splitY, node.width, node.height - splitY);
        } else {
            if (node.width < 10) return false;
            const splitX = Math.floor(node.width * 0.3) + Math.floor(Math.random() * (node.width * 0.4));
            node.left = new this.BSPNode(node.x, node.y, splitX, node.height);
            node.right = new this.BSPNode(node.x + splitX, node.y, node.width - splitX, node.height);
        }
        
        // Recursively split children
        this.splitNode(node.left, depth + 1, maxDepth);
        this.splitNode(node.right, depth + 1, maxDepth);
        
        return true;
    }
    
    createRooms(node) {
        if (node.left && node.right) {
            // Interior node - process children
            this.createRooms(node.left);
            this.createRooms(node.right);
        } else {
            // Leaf node - create room
            const maxWidth = Math.min(node.width - 2, this.maxRoomSize);
            const maxHeight = Math.min(node.height - 2, this.maxRoomSize);
            const roomWidth = Math.max(this.minRoomSize, Math.floor(this.minRoomSize + Math.random() * (maxWidth - this.minRoomSize + 1)));
            const roomHeight = Math.max(this.minRoomSize, Math.floor(this.minRoomSize + Math.random() * (maxHeight - this.minRoomSize + 1)));
            const roomX = node.x + Math.floor(Math.random() * (node.width - roomWidth));
            const roomY = node.y + Math.floor(Math.random() * (node.height - roomHeight));
            
            node.room = { x: roomX, y: roomY, width: roomWidth, height: roomHeight };
            this.rooms.push(node.room);
            
            // Carve out the room
            for (let y = roomY; y < roomY + roomHeight; y++) {
                for (let x = roomX; x < roomX + roomWidth; x++) {
                    this.grid[y][x] = this.FLOOR;
                }
            }
        }
    }
    
    createCorridors(node) {
        if (node.left && node.right) {
            // Recursively create corridors for children first
            this.createCorridors(node.left);
            this.createCorridors(node.right);
            
            // Connect the rooms from left and right subtrees
            const leftRoom = this.getRandomRoom(node.left);
            const rightRoom = this.getRandomRoom(node.right);
            
            if (leftRoom && rightRoom) {
                this.connectRooms(leftRoom, rightRoom);
            }
        }
    }
    
    getRandomRoom(node) {
        // Get a random room from this subtree
        if (node.room) {
            return node.room;
        } else if (node.left && node.right) {
            // Choose randomly from left or right subtree
            if (Math.random() > 0.5) {
                return this.getRandomRoom(node.left) || this.getRandomRoom(node.right);
            } else {
                return this.getRandomRoom(node.right) || this.getRandomRoom(node.left);
            }
        }
        return null;
    }
    
    connectRooms(room1, room2) {
        // Get edge connection points (more natural than center-to-center)
        const connection = this.findBestConnection(room1, room2);
        const x1 = connection.point1.x;
        const y1 = connection.point1.y;
        const x2 = connection.point2.x;
        const y2 = connection.point2.y;
        
        // Create L-shaped corridor with improved pathfinding
        const corridorCells = [];
        
        // First segment (horizontal or vertical based on which is longer)
        if (Math.abs(x2 - x1) > Math.abs(y2 - y1)) {
            // Go horizontally first
            const startX = Math.min(x1, x2);
            const endX = Math.max(x1, x2);
            for (let x = startX; x <= endX; x++) {
                if (this.grid[y1] && this.grid[y1][x] === this.WALL) {
                    this.grid[y1][x] = this.CORRIDOR;
                    corridorCells.push({x, y: y1});
                }
            }
            
            // Then go vertically
            const startY = Math.min(y1, y2);
            const endY = Math.max(y1, y2);
            for (let y = startY; y <= endY; y++) {
                if (this.grid[y] && this.grid[y][x2] === this.WALL) {
                    this.grid[y][x2] = this.CORRIDOR;
                    corridorCells.push({x: x2, y});
                }
            }
        } else {
            // Go vertically first
            const startY = Math.min(y1, y2);
            const endY = Math.max(y1, y2);
            for (let y = startY; y <= endY; y++) {
                if (this.grid[y] && this.grid[y][x1] === this.WALL) {
                    this.grid[y][x1] = this.CORRIDOR;
                    corridorCells.push({x: x1, y});
                }
            }
            
            // Then go horizontally
            const startX = Math.min(x1, x2);
            const endX = Math.max(x1, x2);
            for (let x = startX; x <= endX; x++) {
                if (this.grid[y2] && this.grid[y2][x] === this.WALL) {
                    this.grid[y2][x] = this.CORRIDOR;
                    corridorCells.push({x, y: y2});
                }
            }
        }
        
        // Add doors at room entrances
        this.placeDoors(room1, corridorCells);
        this.placeDoors(room2, corridorCells);
        
        // Add corridor to tracking
        this.corridors.push({
            from: {x: x1, y: y1},
            to: {x: x2, y: y2},
            cells: corridorCells.length,
            type: 'L-shaped'
        });
        
        console.log(`Connected rooms: ${corridorCells.length} corridor cells`);
    }
    
    findBestConnection(room1, room2) {
        // Find the closest edge points between two rooms
        let bestDist = Infinity;
        let bestConnection = null;
        
        // Try connections from each edge of room1 to room2
        const edges1 = this.getRoomEdgePoints(room1);
        const edges2 = this.getRoomEdgePoints(room2);
        
        for (const p1 of edges1) {
            for (const p2 of edges2) {
                const dist = Math.abs(p1.x - p2.x) + Math.abs(p1.y - p2.y);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestConnection = { point1: p1, point2: p2 };
                }
            }
        }
        
        return bestConnection;
    }
    
    getRoomEdgePoints(room) {
        const points = [];
        const centerX = room.x + Math.floor(room.width / 2);
        const centerY = room.y + Math.floor(room.height / 2);
        
        // Add center points of each edge
        points.push(
            { x: centerX, y: room.y }, // top edge
            { x: centerX, y: room.y + room.height - 1 }, // bottom edge
            { x: room.x, y: centerY }, // left edge
            { x: room.x + room.width - 1, y: centerY } // right edge
        );
        
        return points;
    }
    
    placeDoors(room, corridorCells) {
        // Find corridor cells adjacent to room and convert some to doors
        for (const cell of corridorCells) {
            // Check if this corridor cell is adjacent to the room
            if (this.isAdjacentToRoom(cell, room)) {
                // 30% chance to place a door instead of just corridor
                if (Math.random() < 0.3) {
                    this.grid[cell.y][cell.x] = this.DOOR;
                }
            }
        }
    }
    
    isAdjacentToRoom(cell, room) {
        const x = cell.x;
        const y = cell.y;
        
        // Check if the cell is directly adjacent to room boundary
        return (x >= room.x - 1 && x <= room.x + room.width &&
                y >= room.y - 1 && y <= room.y + room.height &&
                !(x >= room.x && x < room.x + room.width && 
                  y >= room.y && y < room.y + room.height));
    }
    
    generateContent() {
        // Clear existing content
        this.content.clear();
        
        // Define content types and their properties
        const traps = [
            {name: 'Spike Pit', danger: 'medium', description: 'DC 15 Perception to spot, 2d6 piercing damage'},
            {name: 'Poison Dart', danger: 'low', description: 'DC 12 Dex save or 1d4 poison damage + poisoned'},
            {name: 'Magic Mouth', danger: 'low', description: 'Triggers alarm when creatures approach'},
            {name: 'Web Trap', danger: 'medium', description: 'DC 14 Dex save or restrained, DC 12 Str to break'},
            {name: 'Fire Runes', danger: 'high', description: 'DC 18 Investigation to disarm, 3d6 fire damage'}
        ];
        
        const treasures = [
            {name: 'Gold Coins', value: 'low', description: '2d6 × 10 gold pieces'},
            {name: 'Gems', value: 'medium', description: '1d3 gems worth 50gp each'},
            {name: 'Magic Scroll', value: 'medium', description: 'Spell scroll (1st-2nd level)'},
            {name: 'Potion Cache', value: 'medium', description: '1d4 healing potions'},
            {name: 'Ancient Artifact', value: 'high', description: 'Rare magic item or relic'},
            {name: 'Jewelry', value: 'low', description: 'Ornate ring or amulet (25-75gp)'}
        ];
        
        const monsters = [
            {name: 'Goblin Scouts', cr: '1/4', description: '1d4 goblins guarding the area'},
            {name: 'Giant Rats', cr: '1/8', description: '2d4 rats, aggressive and hungry'},
            {name: 'Skeleton Warriors', cr: '1/4', description: '1d6 animated skeletons'},
            {name: 'Orc Patrol', cr: '1/2', description: '1d3 orcs on patrol'},
            {name: 'Dire Wolf', cr: '1', description: 'Lone wolf, very territorial'},
            {name: 'Ogre Brute', cr: '2', description: 'Single ogre, probably hungry'},
            {name: 'Gelatinous Cube', cr: '2', description: 'Corridor cleaner, contains treasure'},
            {name: 'Owlbear', cr: '3', description: 'Territorial beast in its lair'}
        ];
        
        // Place content in rooms based on size and type
        this.rooms.forEach((room, index) => {
            const roomSize = room.width * room.height;
            const roomCenter = {
                x: room.x + Math.floor(room.width / 2),
                y: room.y + Math.floor(room.height / 2)
            };
            
            // Larger rooms get more content
            const contentDensity = roomSize > 20 ? 0.7 : roomSize > 8 ? 0.5 : 0.3;
            
            // Maybe place a monster (40% chance for larger rooms, 20% for small)
            if (Math.random() < (roomSize > 15 ? 0.4 : 0.2)) {
                const monster = monsters[Math.floor(Math.random() * monsters.length)];
                const pos = this.getRandomRoomPosition(room);
                if (pos && this.grid[pos.y][pos.x] === this.FLOOR) {
                    this.grid[pos.y][pos.x] = this.MONSTER;
                    this.content.set(`${pos.x},${pos.y}`, {
                        type: 'monster',
                        ...monster
                    });
                }
            }
            
            // Maybe place treasure (30% chance)
            if (Math.random() < contentDensity) {
                const treasure = treasures[Math.floor(Math.random() * treasures.length)];
                const pos = this.getRandomRoomPosition(room);
                if (pos && this.grid[pos.y][pos.x] === this.FLOOR) {
                    this.grid[pos.y][pos.x] = this.TREASURE;
                    this.content.set(`${pos.x},${pos.y}`, {
                        type: 'treasure',
                        ...treasure
                    });
                }
            }
            
            // Maybe place a trap (25% chance, higher for valuable rooms)
            const trapChance = this.hasNearbyTreasure(room) ? 0.4 : 0.25;
            if (Math.random() < trapChance) {
                const trap = traps[Math.floor(Math.random() * traps.length)];
                const pos = this.getRandomRoomPosition(room);
                if (pos && this.grid[pos.y][pos.x] === this.FLOOR) {
                    this.grid[pos.y][pos.x] = this.TRAP;
                    this.content.set(`${pos.x},${pos.y}`, {
                        type: 'trap',
                        ...trap
                    });
                }
            }
        });
        
        console.log(`Generated content: ${Array.from(this.content.values()).filter(c => c.type === 'monster').length} monsters, ${Array.from(this.content.values()).filter(c => c.type === 'treasure').length} treasures, ${Array.from(this.content.values()).filter(c => c.type === 'trap').length} traps`);
    }
    
    getRandomRoomPosition(room) {
        // Get a random position inside the room (not on edges to avoid door overlap)
        const attempts = 10;
        for (let i = 0; i < attempts; i++) {
            const x = room.x + 1 + Math.floor(Math.random() * (room.width - 2));
            const y = room.y + 1 + Math.floor(Math.random() * (room.height - 2));
            if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
                return {x, y};
            }
        }
        return null;
    }
    
    hasNearbyTreasure(room) {
        // Check if this room or adjacent rooms have treasure
        for (let [coords, content] of this.content.entries()) {
            if (content.type === 'treasure') {
                const [x, y] = coords.split(',').map(Number);
                if (x >= room.x - 3 && x <= room.x + room.width + 3 &&
                    y >= room.y - 3 && y <= room.y + room.height + 3) {
                    return true;
                }
            }
        }
        return false;
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context state
        this.ctx.save();
        
        // Apply transformations
        this.ctx.translate(this.offsetX, this.offsetY);
        this.ctx.scale(this.scale, this.scale);
        
        // Calculate visible area to optimize rendering
        const scaledCellSize = this.cellSize * this.scale;
        const startX = Math.max(0, Math.floor(-this.offsetX / scaledCellSize));
        const endX = Math.min(this.width, Math.ceil((this.canvas.width - this.offsetX) / scaledCellSize));
        const startY = Math.max(0, Math.floor(-this.offsetY / scaledCellSize));
        const endY = Math.min(this.height, Math.ceil((this.canvas.height - this.offsetY) / scaledCellSize));
        
        // Draw only visible cells
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const cellType = this.grid[y][x];
                
                switch (cellType) {
                    case this.WALL:
                        this.ctx.fillStyle = this.theme.colors.wall;
                        break;
                    case this.FLOOR:
                        this.ctx.fillStyle = this.theme.colors.floor;
                        break;
                    case this.CORRIDOR:
                        this.ctx.fillStyle = this.theme.colors.corridor;
                        break;
                    case this.DOOR:
                        this.ctx.fillStyle = this.theme.colors.door;
                        break;
                    case this.TRAP:
                        this.ctx.fillStyle = this.theme.colors.trap;
                        break;
                    case this.TREASURE:
                        this.ctx.fillStyle = this.theme.colors.treasure;
                        break;
                    case this.MONSTER:
                        this.ctx.fillStyle = this.theme.colors.monster;
                        break;
                }
                
                this.ctx.fillRect(
                    x * this.cellSize,
                    y * this.cellSize,
                    this.cellSize,
                    this.cellSize
                );
                
                // Draw content symbols at higher zoom levels
                if (this.scale > 1.2 && (cellType === this.TRAP || cellType === this.TREASURE || cellType === this.MONSTER)) {
                    this.ctx.fillStyle = '#000000';
                    this.ctx.font = `${Math.floor(this.cellSize * 0.7)}px Arial`;
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'middle';
                    
                    const centerX = x * this.cellSize + this.cellSize / 2;
                    const centerY = y * this.cellSize + this.cellSize / 2;
                    
                    switch (cellType) {
                        case this.TRAP:
                            this.ctx.fillText('⚠', centerX, centerY);
                            break;
                        case this.TREASURE:
                            this.ctx.fillText('💰', centerX, centerY);
                            break;
                        case this.MONSTER:
                            this.ctx.fillText('👹', centerX, centerY);
                            break;
                    }
                }
                
                // Draw grid lines at higher zoom levels
                if (this.scale > 1.5) {
                    this.ctx.strokeStyle = '#555555';
                    this.ctx.lineWidth = 0.5 / this.scale;
                    this.ctx.strokeRect(
                        x * this.cellSize,
                        y * this.cellSize,
                        this.cellSize,
                        this.cellSize
                    );
                }
            }
        }
        
        // Restore context state
        this.ctx.restore();
        
        // Draw UI overlay
        this.drawUI();
    }
    
    drawUI() {
        // Count content types
        const contentStats = {monsters: 0, treasures: 0, traps: 0};
        for (let content of this.content.values()) {
            if (content.type === 'monster') contentStats.monsters++;
            else if (content.type === 'treasure') contentStats.treasures++;
            else if (content.type === 'trap') contentStats.traps++;
        }
        
        // Draw stats panel (expanded)
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(10, 10, 150, 105);
        this.ctx.fillStyle = '#ffaa00';
        this.ctx.font = '12px Courier New';
        this.ctx.fillText(`Zoom: ${Math.round(this.scale * 100)}%`, 20, 30);
        this.ctx.fillText(`Rooms: ${this.rooms.length}`, 20, 45);
        this.ctx.fillText(`Corridors: ${this.corridors.length}`, 20, 60);
        this.ctx.fillText(`👹 Monsters: ${contentStats.monsters}`, 20, 75);
        this.ctx.fillText(`💰 Treasures: ${contentStats.treasures}`, 20, 90);
        this.ctx.fillText(`⚠ Traps: ${contentStats.traps}`, 20, 105);
        
        // Draw controls hint
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(this.canvas.width - 200, 10, 190, 80);
        this.ctx.fillStyle = '#aaa';
        this.ctx.font = '10px Courier New';
        this.ctx.fillText('Controls:', this.canvas.width - 190, 25);
        this.ctx.fillText('Mouse wheel: Zoom', this.canvas.width - 190, 40);
        this.ctx.fillText('Drag: Pan', this.canvas.width - 190, 52);
        this.ctx.fillText('R: Regenerate', this.canvas.width - 190, 64);
        this.ctx.fillText('0: Reset view', this.canvas.width - 190, 76);
    }
}

// Global dungeon generator instance
let dungeonGen;

// Initialize when page loads
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('dungeonCanvas');
    dungeonGen = new DungeonGenerator(canvas);
    dungeonGen.generate(); // Generate initial dungeon
    updateStats(); // Update UI stats
});

// UI Functions
function generateDungeon() {
    dungeonGen.generate();
    updateStats();
}

function resetView() {
    dungeonGen.resetView();
}

function zoomIn() {
    dungeonGen.zoomIn();
}

function zoomOut() {
    dungeonGen.zoomOut();
}

function updateStats() {
    const stats = document.getElementById('dungeonStats');
    if (stats) {
        const totalCorridorCells = dungeonGen.corridors.reduce((sum, c) => sum + c.cells, 0);
        let doorCount = 0;
        for (let y = 0; y < dungeonGen.height; y++) {
            for (let x = 0; x < dungeonGen.width; x++) {
                if (dungeonGen.grid[y][x] === dungeonGen.DOOR) doorCount++;
            }
        }
        stats.textContent = `Generated ${dungeonGen.rooms.length} rooms, ${dungeonGen.corridors.length} corridors (${totalCorridorCells} cells), ${doorCount} doors`;
    }
}

function exportDungeon() {
    // Count content for metadata
    const contentStats = {monsters: 0, treasures: 0, traps: 0};
    const contentArray = [];
    for (let [coords, content] of dungeonGen.content.entries()) {
        const [x, y] = coords.split(',').map(Number);
        contentArray.push({x, y, ...content});
        if (content.type === 'monster') contentStats.monsters++;
        else if (content.type === 'treasure') contentStats.treasures++;
        else if (content.type === 'trap') contentStats.traps++;
    }
    
    // Create downloadable map data
    const mapData = {
        metadata: {
            algorithm: 'Binary Space Partitioning (BSP)',
            generated: new Date().toISOString(),
            dimensions: { width: dungeonGen.width, height: dungeonGen.height },
            roomCount: dungeonGen.rooms.length,
            corridorCount: dungeonGen.corridors.length,
            contentCounts: contentStats
        },
        rooms: dungeonGen.rooms,
        corridors: dungeonGen.corridors,
        content: contentArray,
        grid: dungeonGen.grid
    };
    
    // Create and download JSON file
    const dataStr = JSON.stringify(mapData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `dungeon-${Date.now()}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    
    // Also export as PNG
    exportAsPNG();
}

function exportAsPNG() {
    // Create a temporary canvas for export (without UI overlay)
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = dungeonGen.width * dungeonGen.cellSize;
    exportCanvas.height = dungeonGen.height * dungeonGen.cellSize;
    const exportCtx = exportCanvas.getContext('2d');
    
    // Draw the dungeon at 1:1 scale
    for (let y = 0; y < dungeonGen.height; y++) {
        for (let x = 0; x < dungeonGen.width; x++) {
            const cellType = dungeonGen.grid[y][x];
            
            switch (cellType) {
                case dungeonGen.WALL:
                    exportCtx.fillStyle = '#333333';
                    break;
                case dungeonGen.FLOOR:
                    exportCtx.fillStyle = '#cccccc';
                    break;
                case dungeonGen.CORRIDOR:
                    exportCtx.fillStyle = '#888888';
                    break;
                case dungeonGen.DOOR:
                    exportCtx.fillStyle = '#ffaa00';
                    break;
                case dungeonGen.TRAP:
                    exportCtx.fillStyle = '#ff4444';
                    break;
                case dungeonGen.TREASURE:
                    exportCtx.fillStyle = '#ffff00';
                    break;
                case dungeonGen.MONSTER:
                    exportCtx.fillStyle = '#ff00ff';
                    break;
            }
            
            exportCtx.fillRect(
                x * dungeonGen.cellSize,
                y * dungeonGen.cellSize,
                dungeonGen.cellSize,
                dungeonGen.cellSize
            );
        }
    }
    
    // Download the image
    const link = document.createElement('a');
    link.href = exportCanvas.toDataURL('image/png');
    link.download = `dungeon-${Date.now()}.png`;
    link.click();
}

// Settings panel functions
function toggleSettings() {
    const panel = document.getElementById('settingsPanel');
    panel.classList.toggle('collapsed');
    
    const header = panel.querySelector('h3');
    if (panel.classList.contains('collapsed')) {
        header.textContent = '⚙️ Generation Settings (Click to expand)';
    } else {
        header.textContent = '⚙️ Generation Settings (Click to collapse)';
    }
}

function applySettings() {
    const width = parseInt(document.getElementById('dungeonWidth').value);
    const height = parseInt(document.getElementById('dungeonHeight').value);
    const minRoomSize = parseInt(document.getElementById('minRoomSize').value);
    const maxRoomSize = parseInt(document.getElementById('maxRoomSize').value);
    const maxDepth = parseInt(document.getElementById('maxDepth').value);
    const contentDensity = document.getElementById('contentDensity').value;
    
    // Update dungeon generator settings
    dungeonGen.width = width;
    dungeonGen.height = height;
    dungeonGen.minRoomSize = minRoomSize;
    dungeonGen.maxRoomSize = maxRoomSize;
    dungeonGen.maxDepth = maxDepth;
    
    // Set content density multipliers
    switch (contentDensity) {
        case 'sparse':
            dungeonGen.contentMultiplier = 0.5;
            break;
        case 'normal':
            dungeonGen.contentMultiplier = 1.0;
            break;
        case 'dense':
            dungeonGen.contentMultiplier = 1.5;
            break;
    }
    
    // Regenerate with new settings
    generateDungeon();
}

let currentTheme = 'classic';

function setTheme(themeName) {
    currentTheme = themeName;
    
    // Update active button
    document.querySelectorAll('.theme-button').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    // Update dungeon generator theme
    dungeonGen.theme = themes[themeName];
    dungeonGen.render();
}