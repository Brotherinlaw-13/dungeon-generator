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
        
        // Cell types
        this.WALL = 0;
        this.FLOOR = 1;
        this.CORRIDOR = 2;
        this.DOOR = 3;
        
        this.initGrid();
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
        
        // Create root node covering entire dungeon area
        const root = new this.BSPNode(1, 1, this.width - 2, this.height - 2);
        
        // Split the space recursively
        this.splitNode(root, 0, 6); // max depth of 6
        
        // Create rooms in leaf nodes
        this.createRooms(root);
        
        // Connect rooms with corridors
        this.createCorridors(root);
        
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
            const roomWidth = Math.floor(node.width * 0.6) + Math.floor(Math.random() * (node.width * 0.3));
            const roomHeight = Math.floor(node.height * 0.6) + Math.floor(Math.random() * (node.height * 0.3));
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
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const cellType = this.grid[y][x];
                
                switch (cellType) {
                    case this.WALL:
                        this.ctx.fillStyle = '#333333';
                        break;
                    case this.FLOOR:
                        this.ctx.fillStyle = '#cccccc';
                        break;
                    case this.CORRIDOR:
                        this.ctx.fillStyle = '#888888';
                        break;
                    case this.DOOR:
                        this.ctx.fillStyle = '#ffaa00';
                        break;
                }
                
                this.ctx.fillRect(
                    x * this.cellSize,
                    y * this.cellSize,
                    this.cellSize,
                    this.cellSize
                );
            }
        }
    }
}

// Global dungeon generator instance
let dungeonGen;

// Initialize when page loads
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('dungeonCanvas');
    dungeonGen = new DungeonGenerator(canvas);
    dungeonGen.generate(); // Generate initial dungeon
});

// UI Functions
function generateDungeon() {
    dungeonGen.generate();
}

function exportDungeon() {
    // TODO: Implement export functionality
    alert("Export functionality coming soon!");
}