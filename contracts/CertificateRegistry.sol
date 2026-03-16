// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CertificateRegistry {
    address public immutable owner;

    struct Certificate {
        string certificateId;
        string studentName;
        string studentId;
        string courseName;
        string issuerName;
        string fileHash;
        string fileCid;
        string fileUrl;
        uint256 issuedAt;
        address issuedBy;
        bool exists;
    }

    mapping(string => Certificate) private certificatesByHash;
    mapping(string => bool) public certificateIdUsed;

    event CertificateIssued(
        string indexed certificateId,
        string indexed fileHash,
        string fileCid,
        string studentName,
        string studentId,
        string fileUrl,
        uint256 issuedAt,
        address indexed issuedBy
    );

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can perform this action");
        _;
    }

    function issueCertificate(
        string memory certificateId,
        string memory studentName,
        string memory studentId,
        string memory courseName,
        string memory issuerName,
        string memory fileHash,
        string memory fileCid,
        string memory fileUrl
    ) external onlyOwner {
        require(bytes(fileHash).length > 0, "Invalid file hash");
        require(!certificatesByHash[fileHash].exists, "Certificate hash already exists");
        require(!certificateIdUsed[certificateId], "Certificate ID already used");

        certificatesByHash[fileHash] = Certificate({
            certificateId: certificateId,
            studentName: studentName,
            studentId: studentId,
            courseName: courseName,
            issuerName: issuerName,
            fileHash: fileHash,
            fileCid: fileCid,
            fileUrl: fileUrl,
            issuedAt: block.timestamp,
            issuedBy: msg.sender,
            exists: true
        });

        certificateIdUsed[certificateId] = true;

        emit CertificateIssued(
            certificateId,
            fileHash,
            fileCid,
            studentName,
            studentId,
            fileUrl,
            block.timestamp,
            msg.sender
        );
    }

    function verifyCertificate(string memory fileHash) external view returns (
        bool valid,
        string memory certificateId,
        string memory studentName,
        string memory studentId,
        string memory courseName,
        string memory issuerName,
        string memory fileCid,
        string memory fileUrl,
        uint256 issuedAt,
        address issuedBy
    ) {
        Certificate memory cert = certificatesByHash[fileHash];
        if (!cert.exists) {
            return (false, "", "", "", "", "", "", "", 0, address(0));
        }

        return (
            true,
            cert.certificateId,
            cert.studentName,
            cert.studentId,
            cert.courseName,
            cert.issuerName,
            cert.fileCid,
            cert.fileUrl,
            cert.issuedAt,
            cert.issuedBy
        );
    }

    function getCertificateByHash(string memory fileHash) external view returns (Certificate memory) {
        require(certificatesByHash[fileHash].exists, "Certificate not found");
        return certificatesByHash[fileHash];
    }
}
