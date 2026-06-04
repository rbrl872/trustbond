// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title TrustBond — Mutual commitment bonds between two addresses
contract TrustBond {
    enum Status { Pending, Active, Dissolved, Broken }

    struct Bond {
        address proposer;
        address partner;
        string terms;
        string category; // "friendship" "business" "community" etc
        Status status;
        uint256 createdAt;
        uint256 activatedAt;
    }

    Bond[] public bonds;
    mapping(address => uint256[]) public myBonds;
    uint256 public totalBonds;

    event BondProposed(uint256 indexed id, address proposer, address partner);
    event BondActivated(uint256 indexed id);
    event BondDissolved(uint256 indexed id, address by);

    function propose(address partner, string calldata terms, string calldata category) external returns (uint256) {
        require(partner != msg.sender, "Cannot bond with self");
        require(bytes(terms).length > 0, "Empty terms");
        uint256 id = bonds.length;
        bonds.push(Bond(msg.sender, partner, terms, category, Status.Pending, block.timestamp, 0));
        myBonds[msg.sender].push(id);
        myBonds[partner].push(id);
        totalBonds++;
        emit BondProposed(id, msg.sender, partner);
        return id;
    }

    function accept(uint256 id) external {
        Bond storage b = bonds[id];
        require(b.partner == msg.sender, "Not the partner");
        require(b.status == Status.Pending, "Not pending");
        b.status = Status.Active;
        b.activatedAt = block.timestamp;
        emit BondActivated(id);
    }

    function dissolve(uint256 id) external {
        Bond storage b = bonds[id];
        require(b.proposer == msg.sender || b.partner == msg.sender, "Not a party");
        require(b.status == Status.Active || b.status == Status.Pending, "Not dissolvable");
        b.status = Status.Dissolved;
        emit BondDissolved(id, msg.sender);
    }

    function getBond(uint256 id) external view returns (
        address proposer, address partner, string memory terms, string memory category,
        uint8 status, uint256 createdAt, uint256 activatedAt
    ) {
        Bond storage b = bonds[id];
        return (b.proposer, b.partner, b.terms, b.category, uint8(b.status), b.createdAt, b.activatedAt);
    }

    function getMyBondIds() external view returns (uint256[] memory) {
        return myBonds[msg.sender];
    }

    function total() external view returns (uint256) { return bonds.length; }
}
